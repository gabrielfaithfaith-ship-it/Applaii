import { randomUUID } from "node:crypto";
import { appendMessages, conversation } from "@/lib/anonymous/actions";
import {
  rejectCrossOrigin,
  rejectMissingAiConfig,
  rejectMissingSessionStore,
  readJson,
} from "@/lib/anonymous/http";
import { resolveSession } from "@/lib/anonymous/session";
import { consumeUsage, releaseUsage } from "@/lib/anonymous/usage";
import type { AnalysisResult, StoredMessage } from "@/lib/anonymous/types";
import { addAnalysis } from "@/lib/anonymous/actions";
import { apiError } from "@/lib/api-response";
import { AiProviderError, PROMPT_VERSION, streamChat } from "@/lib/ai/openai";
import { careerMessages } from "@/lib/ai/prompts";
import { sseEvent } from "@/lib/ai/sse";
import { careerGuidanceSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked =
    rejectCrossOrigin(request) ?? rejectMissingSessionStore() ?? rejectMissingAiConfig();
  if (blocked) return blocked;

  const input = await readJson(request, careerGuidanceSchema);
  if ("error" in input) return input.error;

  const { tokenHash } = await resolveSession();
  const requestId = randomUUID();
  const decision = await consumeUsage(tokenHash, "career_guidance", requestId);
  if (!decision.allowed) {
    return apiError(403, "limit_reached", "This session has reached its career guidance limit.", {
      remaining: decision.remaining,
    });
  }

  const history = (await conversation(tokenHash)) ?? [];
  const messages = careerMessages(
    input.data.background,
    input.data.goal,
    history,
    input.data.question,
  );
  const userText = input.data.question ?? input.data.goal;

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
            tool: "career_guidance",
            content: userText,
            createdAt,
          },
          {
            id: randomUUID(),
            role: "assistant",
            tool: "career_guidance",
            content: answer,
            createdAt: new Date().toISOString(),
          },
        ];
        await appendMessages(tokenHash, entries);
        await addAnalysis(tokenHash, {
          id: randomUUID(),
          tool: "career_guidance",
          result: { text: answer } as AnalysisResult,
          model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
          promptVersion: PROMPT_VERSION,
          createdAt,
        });
        controller.enqueue(sseEvent({ done: true, remaining: decision.remaining }));
        controller.close();
      } catch (error) {
        await releaseUsage(tokenHash, requestId).catch(() => undefined);
        const message =
          error instanceof AiProviderError ? error.message : "The guidance could not be completed.";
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
