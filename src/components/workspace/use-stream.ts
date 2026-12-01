"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { readEventStream } from "@/lib/client/stream";

type DonePayload = { remaining?: Record<string, number> };

export function useStream() {
  const [pending, setPending] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

  const run = useCallback(
    async (
      endpoint: string,
      payload: Record<string, unknown>,
      onDone?: (fullText: string, done: DonePayload) => void,
    ) => {
      if (controllerRef.current) return;
      const controller = new AbortController();
      controllerRef.current = controller;
      setPending(true);
      setError(null);
      setText("");
      let full = "";

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        await readEventStream(response, {
          onDelta(delta) {
            full += delta;
            setText(full);
          },
          onDone(done) {
            onDone?.(full, done);
            setText("");
          },
          onError(message) {
            setError(message);
          },
        });
      } catch (caught) {
        if ((caught as Error).name !== "AbortError") {
          setError(caught instanceof Error ? caught.message : "The AI request failed.");
        }
      } finally {
        controllerRef.current = null;
        setPending(false);
      }
    },
    [],
  );

  const reset = useCallback(() => {
    setText("");
    setError(null);
  }, []);

  return { pending, text, error, run, reset, setError };
}
