import "server-only";

import type { ZodType } from "zod";

export const PROMPT_VERSION = "applaii-anonymous-ai-v1";
const OPENAI_BASE_URL = "https://api.openai.com/v1";
const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

type ProviderConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
};

/**
 * Resolve the configured provider. OpenAI stays the default; a Groq key alone
 * selects Groq's OpenAI-compatible endpoint, and AI_* variables override either.
 */
function providerConfig(): ProviderConfig | null {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const genericKey = process.env.AI_API_KEY?.trim();
  const baseOverride = process.env.AI_BASE_URL?.trim();
  const modelOverride = process.env.AI_MODEL?.trim() || process.env.OPENAI_MODEL?.trim();

  if (genericKey) {
    return {
      apiKey: genericKey,
      baseUrl: baseOverride || OPENAI_BASE_URL,
      model: modelOverride || DEFAULT_OPENAI_MODEL,
    };
  }
  if (openaiKey) {
    return {
      apiKey: openaiKey,
      baseUrl: baseOverride || OPENAI_BASE_URL,
      model: modelOverride || DEFAULT_OPENAI_MODEL,
    };
  }
  if (groqKey) {
    return {
      apiKey: groqKey,
      baseUrl: baseOverride || GROQ_BASE_URL,
      model: modelOverride || DEFAULT_GROQ_MODEL,
    };
  }
  return null;
}

function endpoint(baseUrl: string) {
  return `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
}

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export class AiProviderError extends Error {
  constructor(
    message: string,
    readonly status: number = 502,
  ) {
    super(message);
    this.name = "AiProviderError";
  }
}

export function isAiConfigured() {
  return providerConfig() !== null;
}

function authorization() {
  const config = providerConfig();
  if (!config) throw new AiProviderError("The AI provider is not configured.", 503);
  return `Bearer ${config.apiKey}`;
}

async function errorFrom(response: Response) {
  const raw = await response.text();
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed.error?.message) return parsed.error.message;
  } catch {
    // Fall through to the generic message.
  }
  return `The AI provider returned ${response.status}.`;
}

async function chatRequest(
  body: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<Response> {
  const config = providerConfig();
  if (!config) throw new AiProviderError("The AI provider is not configured.", 503);

  const response = await fetch(endpoint(config.baseUrl), {
    method: "POST",
    headers: {
      Authorization: authorization(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: config.model, ...body }),
    signal,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new AiProviderError(await errorFrom(response), response.status);
  }
  return response;
}

export async function structuredChat<T>(args: {
  name: string;
  schema: Record<string, unknown>;
  parser: ZodType<T>;
  messages: ChatMessage[];
  signal?: AbortSignal;
}): Promise<{ data: T; model: string }> {
  const response = await chatRequest(
    {
      messages: args.messages,
      temperature: 0.2,
      response_format: {
        type: "json_schema",
        json_schema: { name: args.name, strict: true, schema: args.schema },
      },
    },
    args.signal,
  );

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new AiProviderError("The AI provider returned an empty response.");

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new AiProviderError("The AI provider did not return valid JSON.");
  }

  const result = args.parser.safeParse(parsed);
  if (!result.success) {
    throw new AiProviderError("The AI response did not match the expected structure.");
  }
  return { data: result.data, model: providerConfig()?.model ?? "unknown" };
}

/** Yield provider text deltas as they arrive. Nothing is invented locally. */
export async function* streamChat(args: {
  messages: ChatMessage[];
  signal?: AbortSignal;
}): AsyncGenerator<string> {
  const response = await chatRequest(
    { messages: args.messages, temperature: 0.3, stream: true },
    args.signal,
  );
  const reader = response.body?.getReader();
  if (!reader) throw new AiProviderError("The AI provider returned no stream.");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      let chunk: { choices?: Array<{ delta?: { content?: string | null } }> };
      try {
        chunk = JSON.parse(data) as typeof chunk;
      } catch {
        continue;
      }
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) yield delta;
    }
  }
}
