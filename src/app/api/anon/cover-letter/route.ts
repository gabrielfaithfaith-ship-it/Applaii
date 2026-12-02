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
import { apiError } from "@/lib/api-response";
import { verifiedGrounding } from "@/lib/ai/grounding";
import { AiProviderError, PROMPT_VERSION, structuredChat } from "@/lib/ai/openai";
import { coverLetterJsonSchema, coverLetterSchema } from "@/lib/ai/schemas";
import { coverLetterMessages } from "@/lib/ai/prompts";
import { coverLetterSchema as coverLetterInputSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked =
    rejectCrossOrigin(request) ?? rejectMissingSessionStore() ?? rejectMissingAiConfig();
  if (blocked) return blocked;

  const input = await readJson(request, coverLetterInputSchema);
  if ("error" in input) return input.error;

  const { tokenHash } = await resolveSession();
  const document = await findDocument(tokenHash, input.data.documentId);
  if (!document) return apiError(404, "not_found", "Upload a CV in this session first.");

  const requestId = randomUUID();
  const decision = await consumeUsage(tokenHash, "cover_letter", requestId);
  if (!decision.allowed) {
    return apiError(403, "limit_reached", "This session has reached its cover letter limit.", {
      remaining: decision.remaining,
    });
  }

  try {
    let letter = "";
    let grounding: Array<{ claim: string; evidence: string }> = [];
    let model = "";
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const generated = await structuredChat({
        name: "cover_letter",
        schema: coverLetterJsonSchema,
        parser: coverLetterSchema,
        messages: coverLetterMessages(document.text, input.data.jobDescription),
        signal: request.signal,
      });
      const verified = verifiedGrounding(
        document.text,
        input.data.jobDescription,
        generated.data.grounding,
      );
      if (verified.length === 0) {
        if (attempt === 1) {
          throw new AiProviderError(
            "The generated letter could not be verified against the supplied CV. No unverified letter was saved.",
          );
        }
        continue;
      }
      // Keep the letter; drop only the citations that do not appear verbatim in
      // the CV or job description, so one paraphrased quote does not discard a
      // usable letter.
      letter = generated.data.letter;
      grounding = verified;
      model = generated.model;
      break;
    }

    await addAnalysis(tokenHash, {
      id: randomUUID(),
      tool: "cover_letter",
      result: { letter, grounding },
      model,
      promptVersion: PROMPT_VERSION,
      createdAt: new Date().toISOString(),
    });

    return Response.json({ letter, grounding, remaining: decision.remaining });
  } catch (error) {
    await releaseUsage(tokenHash, requestId).catch(() => undefined);
    if (error instanceof AiProviderError) {
      return apiError(error.status, "internal_error", error.message);
    }
    return apiError(500, "internal_error", "The cover letter could not be generated.");
  }
}
