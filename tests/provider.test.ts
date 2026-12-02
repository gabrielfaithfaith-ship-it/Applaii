import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const ENV_KEYS = [
  "OPENAI_API_KEY",
  "GROQ_API_KEY",
  "GEMINI_API_KEY",
  "GOOGLE_API_KEY",
  "CLOUDFLARE_API_TOKEN",
  "CLOUDFLARE_ACCOUNT_ID",
  "AI_API_KEY",
  "AI_BASE_URL",
  "AI_MODEL",
  "OPENAI_MODEL",
] as const;

const saved = new Map<string, string | undefined>();
for (const key of ENV_KEYS) saved.set(key, process.env[key]);

type Ai = typeof import("@/lib/ai/openai");
let ai: Ai;
let requests: Array<{ url: string; headers: Record<string, string>; body: Record<string, unknown> }>;

beforeEach(() => {
  for (const key of ENV_KEYS) Reflect.deleteProperty(process.env, key);
  requests = [];
  vi.stubGlobal("fetch", (url: RequestInfo | URL, init?: RequestInit) => {
    requests.push({
      url: String(url),
      headers: init?.headers as Record<string, string>,
      body: JSON.parse(String(init?.body)) as Record<string, unknown>,
    });
    return Promise.resolve(
      new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }), {
        status: 200,
      }),
    );
  });
});

afterAll(() => {
  vi.unstubAllGlobals();
  for (const [key, value] of saved) {
    if (value === undefined) Reflect.deleteProperty(process.env, key);
    else process.env[key] = value;
  }
});

async function load() {
  ai = await import("@/lib/ai/openai");
  return ai;
}

const parser = z.object({ ok: z.boolean() });
const schema = {
  type: "object",
  additionalProperties: false,
  properties: { ok: { type: "boolean" } },
  required: ["ok"],
};

describe("AI provider resolution", () => {
  it("fails closed without any configured key", async () => {
    const { isAiConfigured } = await load();
    expect(isAiConfigured()).toBe(false);
    await expect(
      ai.structuredChat({ name: "probe", schema, parser, messages: [{ role: "user", content: "hi" }] }),
    ).rejects.toMatchObject({ status: 503 });
  });

  it("uses Groq when only a Groq key is present", async () => {
    process.env.GROQ_API_KEY = "gsk_test";
    const { isAiConfigured } = await load();
    expect(isAiConfigured()).toBe(true);

    const result = await ai.structuredChat({
      name: "probe",
      schema,
      parser,
      messages: [{ role: "user", content: "hi" }],
    });

    expect(requests[0]?.url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(requests[0]?.headers.Authorization).toBe("Bearer gsk_test");
    expect(requests[0]?.body.model).toBe("openai/gpt-oss-120b");
    expect(requests[0]?.body.response_format).toMatchObject({
      type: "json_schema",
      json_schema: { strict: true },
    });
    expect(result).toEqual({ data: { ok: true }, model: "openai/gpt-oss-120b" });
  });

  it("keeps OpenAI as the default when an OpenAI key is present", async () => {
    process.env.OPENAI_API_KEY = "sk_test";
    process.env.GEMINI_API_KEY = "AIza_test";
    process.env.GROQ_API_KEY = "gsk_test";
    await load();

    await ai.structuredChat({
      name: "probe",
      schema,
      parser,
      messages: [{ role: "user", content: "hi" }],
    });

    expect(requests[0]?.url).toBe("https://api.openai.com/v1/chat/completions");
    expect(requests[0]?.headers.Authorization).toBe("Bearer sk_test");
    expect(requests[0]?.body.model).toBe("gpt-4o-mini");
  });

  it("uses Gemini when only a Gemini key is present", async () => {
    process.env.GEMINI_API_KEY = "AIza_test";
    const { isAiConfigured, configuredModel } = await load();
    expect(isAiConfigured()).toBe(true);

    const result = await ai.structuredChat({
      name: "probe",
      schema,
      parser,
      messages: [{ role: "user", content: "hi" }],
    });

    expect(requests[0]?.url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    );
    expect(requests[0]?.headers.Authorization).toBe("Bearer AIza_test");
    expect(requests[0]?.body.model).toBe("gemini-3.5-flash-lite");
    expect(result).toEqual({ data: { ok: true }, model: "gemini-3.5-flash-lite" });
    expect(configuredModel()).toBe("gemini-3.5-flash-lite");
    // Gemini's schema translation rejects additionalProperties.
    expect(JSON.stringify(requests[0]?.body.response_format)).not.toContain(
      "additionalProperties",
    );
  });

  it("prefers Gemini over Groq when both keys are present", async () => {
    process.env.GEMINI_API_KEY = "AIza_test";
    process.env.GROQ_API_KEY = "gsk_test";
    await load();

    await ai.structuredChat({
      name: "probe",
      schema,
      parser,
      messages: [{ role: "user", content: "hi" }],
    });

    expect(requests[0]?.url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    );
  });

  it("uses Cloudflare Workers AI when its token and account id are present", async () => {
    process.env.CLOUDFLARE_API_TOKEN = "cf_test";
    process.env.CLOUDFLARE_ACCOUNT_ID = "abc123";
    const { isAiConfigured, configuredModel } = await load();
    expect(isAiConfigured()).toBe(true);

    const result = await ai.structuredChat({
      name: "probe",
      schema,
      parser,
      messages: [{ role: "user", content: "hi" }],
    });

    expect(requests[0]?.url).toBe(
      "https://api.cloudflare.com/client/v4/accounts/abc123/ai/v1/chat/completions",
    );
    expect(requests[0]?.headers.Authorization).toBe("Bearer cf_test");
    expect(requests[0]?.body.model).toBe("@cf/openai/gpt-oss-120b");
    expect(configuredModel()).toBe("@cf/openai/gpt-oss-120b");
    expect(result).toEqual({ data: { ok: true }, model: "@cf/openai/gpt-oss-120b" });
  });

  it("retries in JSON mode when a provider rejects a strict schema", async () => {
    process.env.GEMINI_API_KEY = "AIza_test";
    await load();

    vi.stubGlobal("fetch", (url: RequestInfo | URL, init?: RequestInit) => {
      requests.push({
        url: String(url),
        headers: init?.headers as Record<string, string>,
        body: JSON.parse(String(init?.body)) as Record<string, unknown>,
      });
      if (requests.length === 1) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ error: { message: "response_format json_schema is not supported" } }),
            { status: 400 },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: '```json\n{"ok":true}\n```' } }],
          }),
          { status: 200 },
        ),
      );
    });

    const result = await ai.structuredChat({
      name: "probe",
      schema,
      parser,
      messages: [{ role: "user", content: "hi" }],
    });

    expect(result.data).toEqual({ ok: true });
    expect(requests).toHaveLength(2);
    expect(requests[1]?.body.response_format).toEqual({ type: "json_object" });
    const retryMessages = requests[1]?.body.messages as Array<{ role: string; content: string }>;
    expect(retryMessages[0]?.role).toBe("system");
    expect(retryMessages[0]?.content).toContain("JSON Schema");
  });

  it("steps down when a provider answers 200 with prose instead of JSON", async () => {
    process.env.GROQ_API_KEY = "gsk_test";
    await load();

    vi.stubGlobal("fetch", (url: RequestInfo | URL, init?: RequestInit) => {
      requests.push({
        url: String(url),
        headers: init?.headers as Record<string, string>,
        body: JSON.parse(String(init?.body)) as Record<string, unknown>,
      });
      if (requests.length === 1) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              choices: [{ message: { content: "Sure! Here is the analysis you asked for." } }],
            }),
            { status: 200 },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: 'Result: {"ok": true} — done.' } }],
          }),
          { status: 200 },
        ),
      );
    });

    const result = await ai.structuredChat({
      name: "probe",
      schema,
      parser,
      messages: [{ role: "user", content: "hi" }],
    });

    expect(result.data).toEqual({ ok: true });
    expect(requests).toHaveLength(2);
    expect(requests[1]?.body.response_format).toEqual({ type: "json_object" });
  });

  it("retries once when a free tier answers 429", async () => {
    process.env.GROQ_API_KEY = "gsk_test";
    await load();

    vi.stubGlobal("fetch", (url: RequestInfo | URL, init?: RequestInit) => {
      requests.push({
        url: String(url),
        headers: init?.headers as Record<string, string>,
        body: JSON.parse(String(init?.body)) as Record<string, unknown>,
      });
      if (requests.length === 1) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              error: { message: "Rate limit reached. Please try again in 0.05s." },
            }),
            { status: 429 },
          ),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }), {
          status: 200,
        }),
      );
    });

    const result = await ai.structuredChat({
      name: "probe",
      schema,
      parser,
      messages: [{ role: "user", content: "hi" }],
    });

    expect(result.data).toEqual({ ok: true });
    expect(requests).toHaveLength(2);
  });

  it("drops response_format entirely when a provider rejects JSON mode too", async () => {
    process.env.CLOUDFLARE_API_TOKEN = "cf_test";
    process.env.CLOUDFLARE_ACCOUNT_ID = "abc123";
    await load();

    vi.stubGlobal("fetch", (url: RequestInfo | URL, init?: RequestInit) => {
      requests.push({
        url: String(url),
        headers: init?.headers as Record<string, string>,
        body: JSON.parse(String(init?.body)) as Record<string, unknown>,
      });
      if (requests.length < 3) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ error: { message: "response_format is not supported by this model" } }),
            { status: 400 },
          ),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }), {
          status: 200,
        }),
      );
    });

    const result = await ai.structuredChat({
      name: "probe",
      schema,
      parser,
      messages: [{ role: "user", content: "hi" }],
    });

    expect(result.data).toEqual({ ok: true });
    expect(requests).toHaveLength(3);
    expect(requests[2]?.body.response_format).toBeUndefined();
    const promptMessages = requests[2]?.body.messages as Array<{ role: string; content: string }>;
    expect(promptMessages[0]?.content).toContain("JSON Schema");
  });

  it("honours a model override and a custom compatible endpoint", async () => {
    process.env.GROQ_API_KEY = "gsk_test";
    process.env.AI_MODEL = "openai/gpt-oss-20b";
    process.env.AI_BASE_URL = "https://example.test/v1/";
    await load();

    await ai.structuredChat({
      name: "probe",
      schema,
      parser,
      messages: [{ role: "user", content: "hi" }],
    });

    expect(requests[0]?.url).toBe("https://example.test/v1/chat/completions");
    expect(requests[0]?.body.model).toBe("openai/gpt-oss-20b");
  });
});
