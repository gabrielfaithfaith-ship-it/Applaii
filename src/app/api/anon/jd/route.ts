import { randomUUID } from "node:crypto";
import { addAnalysis, findDocument } from "@/lib/anonymous/actions";
import {
  rejectCrossOrigin,
  rejectMissingAiConfig,
  rejectMissingSessionStore,
  readJson,
} from "@/lib/anonymous/http";
import { resolveSession } from "@/lib/anonymous/session";
import { consumeUsage, releaseUsage } from "@/lib/anonymous/usage";
import type { JdAnalysis } from "@/lib/anonymous/types";
import { apiError } from "@/lib/api-response";
import { grounded, NO_EVIDENCE_SENTENCE } from "@/lib/ai/grounding";
import { AiProviderError, PROMPT_VERSION, structuredChat } from "@/lib/ai/openai";
import { jdAnalysisJsonSchema, jdAnalysisSchema } from "@/lib/ai/schemas";
import { jdAnalysisMessages } from "@/lib/ai/prompts";
import { jobDescriptionSchema } from "@/lib/validation";
import type { JdAnalysisPayload as Payload } from "@/lib/ai/schemas";

export const runtime = "nodejs";

function groundedAnalysis(payload: Payload, cvText: string, jobDescription: string): JdAnalysis {
  const filter = (items: Payload["matchingQualifications"]) =>
    items.filter((item) => {
      if (!grounded(jobDescription, item.requirement)) return false;
      if (item.status === "not_evidenced") return item.cvEvidence === NO_EVIDENCE_SENTENCE;
      return grounded(cvText, item.cvEvidence);
    });
  return {
    summary: payload.summary,
    matchingQualifications: filter(payload.matchingQualifications),
    missingRequirements: filter(payload.missingRequirements),
    skillGaps: filter(payload.skillGaps),
  };
}

export async function POST(request: Request) {
  const blocked =
    rejectCrossOrigin(request) ?? rejectMissingSessionStore() ?? rejectMissingAiConfig();
  if (blocked) return blocked;

  const input = await readJson(request, jobDescriptionSchema);
  if ("error" in input) return input.error;

  const { tokenHash } = await resolveSession();
  const document = await findDocument(tokenHash, input.data.documentId);
  if (!document) return apiError(404, "not_found", "Upload a CV in this session first.");

  const requestId = randomUUID();
  const decision = await consumeUsage(tokenHash, "jd_analysis", requestId);
  if (!decision.allowed) {
    return apiError(403, "limit_reached", "This session has reached its job analysis limit.", {
      remaining: decision.remaining,
    });
  }

  try {
    const { data, model } = await structuredChat({
      name: "job_description_analysis",
      schema: jdAnalysisJsonSchema,
      parser: jdAnalysisSchema,
      messages: jdAnalysisMessages(document.text, input.data.jobDescription),
      signal: request.signal,
    });
    const analysis = groundedAnalysis(data, document.text, input.data.jobDescription);
    await addAnalysis(tokenHash, {
      id: randomUUID(),
      tool: "jd_analysis",
      result: analysis,
      model,
      promptVersion: PROMPT_VERSION,
      createdAt: new Date().toISOString(),
    });

    return Response.json({ analysis, remaining: decision.remaining });
  } catch (error) {
    await releaseUsage(tokenHash, requestId).catch(() => undefined);
    if (error instanceof AiProviderError) {
      return apiError(error.status, "internal_error", error.message);
    }
    return apiError(500, "internal_error", "The job description could not be analysed.");
  }
}
