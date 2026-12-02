import { randomUUID } from "node:crypto";
import { apiError } from "@/lib/api-response";
import {
  cvAnalysisJsonSchema,
  cvAnalysisSchema,
  type CvAnalysisPayload,
} from "@/lib/ai/schemas";
import { cvAnalysisMessages } from "@/lib/ai/prompts";
import { AiProviderError, PROMPT_VERSION, structuredChat } from "@/lib/ai/openai";
import { NO_EVIDENCE_SENTENCE, grounded, groundedOnly } from "@/lib/ai/grounding";
import { addAnalysis, addDocument } from "@/lib/anonymous/actions";
import {
  rejectCrossOrigin,
  rejectMissingAiConfig,
  rejectMissingSessionStore,
} from "@/lib/anonymous/http";
import { resolveSession } from "@/lib/anonymous/session";
import { consumeUsage, releaseUsage } from "@/lib/anonymous/usage";
import type { CvAnalysis, StoredAnalysis, StoredDocument } from "@/lib/anonymous/types";
import { extractDocumentText, validateCvFile } from "@/lib/resume/text";

export const runtime = "nodejs";

const MAX_TEXT_CHARS = 40_000;

function groundedAnalysis(payload: CvAnalysisPayload, cvText: string): CvAnalysis {
  const findings = (items: CvAnalysisPayload["strengths"]) => groundedOnly(items, cvText);
  // Notes about what a CV omits, and advice about what to do next, cannot quote
  // the CV by definition. Keep them, but label the evidence honestly rather than
  // silently deleting the most useful part of the report.
  const advisory = <T extends { evidence: string }>(items: T[]): T[] =>
    items.map((item) =>
      grounded(cvText, item.evidence) ? item : { ...item, evidence: NO_EVIDENCE_SENTENCE },
    );
  return {
    summary: payload.summary,
    strengths: findings(payload.strengths),
    weaknesses: findings(payload.weaknesses),
    missingInformation: advisory(payload.missingInformation),
    vagueDescriptions: findings(payload.vagueDescriptions),
    formatting: findings(payload.formatting),
    ats: findings(payload.ats),
    recommendations: advisory(payload.recommendations),
  };
}

export async function POST(request: Request) {
  const blocked =
    rejectCrossOrigin(request) ?? rejectMissingSessionStore() ?? rejectMissingAiConfig();
  if (blocked) return blocked;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return apiError(400, "invalid_input", "Send the CV as a multipart form upload.");
  }

  const file = form.get("file");
  if (!(file instanceof File)) return apiError(400, "invalid_input", "Choose a CV to upload.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const validation = validateCvFile({
    name: file.name,
    type: file.type,
    size: file.size,
    bytes,
  });
  if (!validation.ok) return apiError(400, "invalid_input", validation.error);

  let cvText: string;
  try {
    cvText = await extractDocumentText(bytes, validation.kind);
  } catch (error) {
    return apiError(
      422,
      "invalid_input",
      error instanceof Error ? error.message : "The document could not be read.",
    );
  }
  if (cvText.length > MAX_TEXT_CHARS) {
    return apiError(
      422,
      "invalid_input",
      `This document has ${cvText.length.toLocaleString()} characters of text. Use a CV with under ${MAX_TEXT_CHARS.toLocaleString()} characters.`,
    );
  }

  const { tokenHash } = await resolveSession();
  const requestId = randomUUID();
  const decision = await consumeUsage(tokenHash, "cv_analysis", requestId);
  if (!decision.allowed) {
    return apiError(
      403,
      "limit_reached",
      "This temporary session has used its CV analysis. Start a fresh session to analyse another CV.",
      { remaining: decision.remaining },
    );
  }

  try {
    const { data, model } = await structuredChat({
      name: "cv_analysis",
      schema: cvAnalysisJsonSchema,
      parser: cvAnalysisSchema,
      messages: cvAnalysisMessages(cvText),
      signal: request.signal,
    });
    const analysis = groundedAnalysis(data, cvText);

    const documentId = randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString();

    const document: StoredDocument = {
      id: documentId,
      name: validation.safeName,
      mimeType: file.type,
      size: file.size,
      createdAt: now.toISOString(),
      expiresAt,
      text: cvText,
    };
    const record: StoredAnalysis = {
      id: randomUUID(),
      tool: "cv_analysis",
      result: analysis,
      model,
      promptVersion: PROMPT_VERSION,
      createdAt: now.toISOString(),
    };

    await addDocument(tokenHash, document);
    await addAnalysis(tokenHash, record);

    return Response.json({
      documentId,
      analysis,
      model,
      remaining: decision.remaining,
      expiresAt,
    });
  } catch (error) {
    await releaseUsage(tokenHash, requestId).catch(() => undefined);
    if (error instanceof AiProviderError) {
      return apiError(error.status, "internal_error", error.message);
    }
    return apiError(500, "internal_error", "The CV could not be analysed. Please try again.");
  }
}
