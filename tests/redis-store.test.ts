import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

type Entry = { value: string; expiresAt: number | null };

const data = new Map<string, Entry>();
const sent: string[][] = [];

function live(key: string): Entry | null {
  const entry = data.get(key);
  if (!entry) return null;
  if (entry.expiresAt !== null && entry.expiresAt <= Date.now()) {
    data.delete(key);
    return null;
  }
  return entry;
}

/** Minimal in-memory stand-in for the Upstash REST command interface. */
function fakeFetch(_input: RequestInfo | URL, init?: RequestInit) {
  const args = JSON.parse(String(init?.body)) as string[];
  sent.push(args);
  const [command, key, value, ...rest] = args;
  let result: unknown = null;

  switch (command) {
    case "SET": {
      if (rest.includes("NX") && live(key)) break;
      let expiresAt: number | null = null;
      const ex = rest.indexOf("EX");
      if (ex >= 0) expiresAt = Date.now() + Number(rest[ex + 1]) * 1000;
      const px = rest.indexOf("PX");
      if (px >= 0) expiresAt = Date.now() + Number(rest[px + 1]);
      data.set(key, { value, expiresAt });
      result = "OK";
      break;
    }
    case "GET":
      result = live(key)?.value ?? null;
      break;
    case "DEL":
      result = live(key) ? Number(data.delete(key)) : 0;
      break;
    case "EVAL": {
      const lockKey = args[3];
      const holder = args[4];
      if (live(lockKey)?.value === holder) {
        data.delete(lockKey);
        result = 1;
      } else {
        result = 0;
      }
      break;
    }
    default:
      throw new Error(`Unexpected Redis command: ${command}`);
  }

  return Promise.resolve(new Response(JSON.stringify({ result }), { status: 200 }));
}

type RedisStore = typeof import("@/lib/anonymous/redis-store");
let redis: RedisStore;

beforeAll(async () => {
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.test/";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
  Reflect.deleteProperty(process.env, "KV_REST_API_URL");
  Reflect.deleteProperty(process.env, "KV_REST_API_TOKEN");
  vi.stubGlobal("fetch", fakeFetch);
  redis = await import("@/lib/anonymous/redis-store");
});

beforeEach(() => {
  data.clear();
  sent.length = 0;
});

afterAll(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(process.env, "UPSTASH_REDIS_REST_URL");
  Reflect.deleteProperty(process.env, "UPSTASH_REDIS_REST_TOKEN");
});

const token = "e".repeat(64);

describe("redis-backed anonymous workspace", () => {
  it("stores session state with a six-hour expiry and reads it back", async () => {
    expect(redis.isRedisConfigured()).toBe(true);

    const created = await redis.createSession(token);
    const setCommand = sent.find((args) => args[0] === "SET" && args[1] === `applaii:v1:session:${token}`);
    expect(setCommand).toBeDefined();
    expect(setCommand).toContain("EX");

    const loaded = await redis.loadSession(token);
    expect(loaded?.id).toBe(created.id);
    expect(loaded?.tokenHash).toBe(token);
  });

  it("persists mutations and refreshes the stored copy", async () => {
    await redis.createSession(token);
    await redis.mutateSession(token, (state) => {
      state.documents.push({
        id: "doc-1",
        name: "cv.pdf",
        mimeType: "application/pdf",
        size: 10,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
        text: "Text",
      });
    });

    const loaded = await redis.loadSession(token);
    expect(loaded?.documents[0]?.name).toBe("cv.pdf");
  });

  it("returns null for expired state and removes the key", async () => {
    await redis.createSession(token);
    await redis.mutateSession(token, (state) => {
      state.expiresAt = new Date(Date.now() - 1000).toISOString();
    });

    expect(await redis.loadSession(token)).toBeNull();
    expect(data.has(`applaii:v1:session:${token}`)).toBe(false);
  });

  it("enforces usage limits through the shared store", async () => {
    const usage = await import("@/lib/anonymous/usage");
    await redis.createSession("f".repeat(64));

    const first = await usage.consumeUsage("f".repeat(64), "cv_analysis", "req-1");
    const second = await usage.consumeUsage("f".repeat(64), "cv_analysis", "req-2");
    expect(first.allowed).toBe(true);
    expect(second).toMatchObject({ allowed: false, reason: "limit_reached" });
  });

  it("removes a session and releases its lock", async () => {
    await redis.createSession(token);
    expect(await redis.destroySession(token)).toBe(true);
    expect(await redis.loadSession(token)).toBeNull();
    expect([...data.keys()].every((key) => !key.startsWith("applaii:v1:lock:"))).toBe(true);
  });
});
