import "server-only";

import type { ZodType } from "zod";

export const PROMPT_VERSION = "applaii-anonymous-ai-v1";
const OPENAI_BASE_URL = "https://api.openai.com/v1";
const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_CLOUDFLARE_MODEL = "@cf/openai/gpt-oss-120b";
/** Enough room for reasoning plus a full structured report. */
const STRUCTURED_MAX_TOKENS = 4096;

type ProviderKind = "openai" | "groq" | "gemini" | "cloudflare" | "compatible";

type ProviderConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
  kind: ProviderKind;
};

function cloudflareBaseUrl(accountId: string) {
  return `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1`;
}

/**
 * Resolve the configured provider. All providers use the OpenAI Chat Completions
 * format. An explicit AI_API_KEY wins, then OpenAI, Gemini, Cloudflare and Groq.
 */
function providerConfig(): ProviderConfig | null {
  const genericKey = process.env.AI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  const cloudflareToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  const cloudflareAccount = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const baseOverride = process.env.AI_BASE_URL?.trim();
  const modelOverride = process.env.AI_MODEL?.trim() || process.env.OPENAI_MODEL?.trim();

  if (genericKey) {
    return {
      apiKey: genericKey,
      baseUrl: baseOverride || OPENAI_BASE_URL,
      model: modelOverride || DEFAULT_OPENAI_MODEL,
      kind: "compatible",
    };
  }
  if (openaiKey) {
    return {
      apiKey: openaiKey,
      baseUrl: baseOverride || OPENAI_BASE_URL,
      model: modelOverride || DEFAULT_OPENAI_MODEL,
      kind: "openai",
    };
  }
  if (geminiKey) {
    return {
      apiKey: geminiKey,
      baseUrl: baseOverride || GEMINI_BASE_URL,
      model: modelOverride || DEFAULT_GEMINI_MODEL,
      kind: "gemini",
    };
  }
  if (cloudflareToken && cloudflareAccount) {
    return {
      apiKey: cloudflareToken,
      baseUrl: baseOverride || cloudflareBaseUrl(cloudflareAccount),
      model: modelOverride || DEFAULT_CLOUDFLARE_MODEL,
      kind: "cloudflare",
    };
  }
  if (groqKey) {
    return {
      apiKey: groqKey,
      baseUrl: baseOverride || GROQ_BASE_URL,
      model: modelOverride || DEFAULT_GROQ_MODEL,
      kind: "groq",
    };
  }
  return null;
}

/** The model recorded with stored analyses, or null when nothing is configured. */
export function configuredModel() {
  return providerConfig()?.model ?? null;
}

/** Google's schema translation rejects JSON Schema keywords it does not model. */
function withoutUnsupportedKeywords(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutUnsupportedKeywords);
  if (!value || typeof value !== "object") return value;
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (key === "additionalProperties") continue;
    result[key] = withoutUnsupportedKeywords(child);
  }
  return result;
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

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);
const MAX_RETRY_WAIT_MS = 15_000;

/** Respect Retry-After, or the wait the provider states in its message. */
function retryDelayMs(response: Response, message: string) {
  const header = Number(response.headers.get("retry-after"));
  if (Number.isFinite(header) && header > 0) {
    return Math.min(header * 1000, MAX_RETRY_WAIT_MS);
  }
  const stated = /try again in ([\d.]+)\s*s/i.exec(message);
  if (stated) return Math.min(Math.ceil(Number(stated[1]) * 1000), MAX_RETRY_WAIT_MS);
  return 2_000;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function chatRequest(
  body: Record<string, unknown>,
  signal?: AbortSignal,
  attempt = 0,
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
    const message = await errorFrom(response);
    // Free tiers throttle aggressively. One short, bounded retry keeps a
    // transient limit from discarding work the user already waited for.
    if (attempt === 0 && RETRYABLE_STATUS.has(response.status)) {
      await sleep(retryDelayMs(response, message));
      return chatRequest(body, signal, attempt + 1);
    }
    throw new AiProviderError(message, response.status);
  }
  return response;
}

type StructuredArgs<T> = {
  name: string;
  schema: Record<string, unknown>;
  parser: ZodType<T>;
  messages: ChatMessage[];
  signal?: AbortSignal;
};

function parseJsonContent(content: string): unknown {
  const trimmed = content.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)\s*```/i.exec(trimmed);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  try {
    return JSON.parse(candidate);
  } catch {
    // Some models wrap JSON in a sentence. Take the outermost object instead of
    // giving up, but never invent a payload if no object is present.
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start === -1 || end <= start) throw new Error("No JSON object found.");
    return JSON.parse(candidate.slice(start, end + 1));
  }
}

function schemaRejected(error: unknown) {
  return (
    error instanceof AiProviderError &&
    (error.status === 400 || error.status === 422) &&
    /response.?format|json.?schema|schema|structured|generate json/i.test(error.message)
  );
}

/** A 200 response that is not usable JSON still deserves the next fallback. */
function unusableOutput(error: unknown) {
  return (
    error instanceof AiProviderError &&
    /not return valid JSON|expected structure|returned an empty response/i.test(error.message)
  );
}

type StructuredMode = "json_schema" | "json_object" | "prompt";

async function requestStructured<T>(
  args: StructuredArgs<T>,
  mode: StructuredMode,
): Promise<{ data: T; model: string }> {
  const config = providerConfig();
  if (!config) throw new AiProviderError("The AI provider is not configured.", 503);

  const schema =
    config.kind === "gemini" ? withoutUnsupportedKeywords(args.schema) : args.schema;
  const messages =
    mode === "json_schema"
      ? args.messages
      : [
          {
            role: "system" as const,
            content:
              "Return only a single JSON object matching this JSON Schema. Do not wrap it in Markdown or add commentary. " +
              JSON.stringify(schema),
          },
          ...args.messages,
        ];

  const responseFormat =
    mode === "json_schema"
      ? {
          response_format: {
            type: "json_schema",
            json_schema: { name: args.name, strict: true, schema },
          },
        }
      : mode === "json_object"
        ? { response_format: { type: "json_object" } }
        : {};

  const response = await chatRequest(
    {
      messages,
      temperature: 0.2,
      // Reasoning models spend part of the completion budget on hidden tokens.
      // Without headroom the JSON is truncated and the provider rejects it.
      ...(config.kind === "groq" || config.kind === "openai"
        ? { max_completion_tokens: STRUCTURED_MAX_TOKENS }
        : {}),
      // Keep Groq's reasoning short so the whole object fits comfortably.
      ...(config.kind === "groq" ? { reasoning_effort: "low" } : {}),
      ...responseFormat,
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
    parsed = parseJsonContent(content);
  } catch {
    throw new AiProviderError("The AI provider did not return valid JSON.");
  }

  const result = args.parser.safeParse(parsed);
  if (!result.success) {
    throw new AiProviderError("The AI response did not match the expected structure.");
  }
  return { data: result.data, model: config.model };
}

export async function structuredChat<T>(
  args: StructuredArgs<T>,
): Promise<{ data: T; model: string }> {
  const modes: StructuredMode[] = ["json_schema", "json_object", "prompt"];
  for (const [index, mode] of modes.entries()) {
    try {
      return await requestStructured(args, mode);
    } catch (error) {
      // Some compatible providers accept only JSON mode, and a few reject
      // response_format entirely or answer with prose. Fall back one step at a
      // time; Zod still validates whatever comes back.
      const last = index === modes.length - 1;
      if (last || !(schemaRejected(error) || unusableOutput(error))) throw error;
    }
  }
  throw new AiProviderError("The AI provider did not accept a structured request.");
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
