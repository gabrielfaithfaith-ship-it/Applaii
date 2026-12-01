import { randomUUID } from "node:crypto";
import { appendMessages, conversation, findDocument, latestAnalysis } from "@/lib/anonymous/actions";
import {
  rejectCrossOrigin,
  rejectMissingAiConfig,
  rejectMissingSessionStore,
  readJson,
} from "@/lib/anonymous/http";
import { resolveSession } from "@/lib/anonymous/session";
import { consumeUsage, releaseUsage } from "@/lib/anonymous/usage";
import type { CvAnalysis, StoredMessage } from "@/lib/anonymous/types";
import { apiError } from "@/lib/api-response";
import { followUpMessages } from "@/lib/ai/prompts";
import { AiProviderError, streamChat } from "@/lib/ai/openai";
import { sseEvent } from "@/lib/ai/sse";
import { followUpSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked =
    rejectCrossOrigin(request) ?? rejectMissingSessionStore() ?? rejectMissingAiConfig();
  if (blocked) return blocked;

  const input = await readJson(request, followUpSchema);
  if ("error" in input) return input.error;

  const { tokenHash } = await resolveSession();
  const document = await findDocument(tokenHash, input.data.documentId);
  if (!document) return apiError(404, "not_found", "Upload a CV in this session first.");

  const analysisRecord = await latestAnalysis(tokenHash, "cv_analysis");
  if (!analysisRecord) return apiError(404, "not_found", "Analyse the CV before asking a question.");

  const requestId = randomUUID();
  const decision = await consumeUsage(tokenHash, "follow_up", requestId);
  if (!decision.allowed) {
    return apiError(403, "limit_reached", "This session has reached its follow-up limit.", {
      remaining: decision.remaining,
    });
  }

  const history = (await conversation(tokenHash)) ?? [];
  const messages = followUpMessages(
    document.text,
    analysisRecord.result as CvAnalysis,
    history,
    input.data.question,
  );

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let answer = "";
      try {
        for await (const delta of streamChat({ messages, signal: request.signal })) {
          answer += delta;
          controller.enqueue(sseEvent({ delta }));
        }
        if (!answer.trim()) throw new AiProviderError("The AI provider returned an empty response.");

        const createdAt = new Date().toISOString();
        const entries: StoredMessage[] = [
          {
            id: randomUUID(),
            role: "user",
            tool: "follow_up",
            content: input.data.question,
            createdAt,
          },
          {
            id: randomUUID(),
            role: "assistant",
            tool: "follow_up",
            content: answer,
            createdAt: new Date().toISOString(),
          },
        ];
        await appendMessages(tokenHash, entries);
        controller.enqueue(sseEvent({ done: true, remaining: decision.remaining }));
        controller.close();
      } catch (error) {
        await releaseUsage(tokenHash, requestId).catch(() => undefined);
        const message =
          error instanceof AiProviderError ? error.message : "The follow-up could not be completed.";
        controller.enqueue(sseEvent({ error: message }, "error"));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
