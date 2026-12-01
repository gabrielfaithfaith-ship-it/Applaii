/** Parse the small SSE protocol used by the Applaii streaming AI endpoints. */

export type StreamHandlers = {
  onDelta: (delta: string) => void;
  onDone?: (payload: { remaining?: Record<string, number> }) => void;
  onError: (message: string) => void;
};

export async function readEventStream(response: Response, handlers: StreamHandlers) {
  if (!response.ok) {
    let message = `Request failed (${response.status}).`;
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      if (body.error?.message) message = body.error.message;
    } catch {
      // Keep the generic message.
    }
    handlers.onError(message);
    return;
  }

  const reader = response.body?.getReader();
  if (!reader) {
    handlers.onError("The response stream was unavailable.");
    return;
  }

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";

    for (const block of blocks) {
      const lines = block.split("\n");
      const event = lines.find((line) => line.startsWith("event:"))?.slice(6).trim() ?? "message";
      const dataLine = lines.find((line) => line.startsWith("data:"))?.slice(5).trim();
      if (!dataLine) continue;
      let payload: Record<string, unknown>;
      try {
        payload = JSON.parse(dataLine) as Record<string, unknown>;
      } catch {
        continue;
      }
      if (event === "error") {
        handlers.onError(typeof payload.error === "string" ? payload.error : "The AI request failed.");
      } else if (payload.done) {
        handlers.onDone?.({ remaining: payload.remaining as Record<string, number> | undefined });
      } else if (typeof payload.delta === "string") {
        handlers.onDelta(payload.delta);
      }
    }
  }
}
