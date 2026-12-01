import "server-only";

import { randomUUID } from "node:crypto";
import { SESSION_TTL_SECONDS, type AnonymousState } from "./types";

const SESSION_PREFIX = "applaii:v1:session:";
const LOCK_PREFIX = "applaii:v1:lock:";
const RELEASE_LOCK =
  "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";

type RedisEnv = { url: string; token: string };

function redisEnv(): RedisEnv | null {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

/** True when a shared Redis store is configured for serverless deployments. */
export function isRedisConfigured() {
  return redisEnv() !== null;
}

async function command<T>(args: string[]): Promise<T> {
  const env = redisEnv();
  if (!env) throw new Error("Shared session storage is not configured.");

  const response = await fetch(env.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`Shared session storage rejected a request (${response.status}).`);
  }
  const payload = (await response.json()) as { result?: T; error?: string };
  if (payload.error) throw new Error(payload.error);
  return payload.result as T;
}

function sessionKey(tokenHash: string) {
  return `${SESSION_PREFIX}${tokenHash}`;
}

function validState(state: AnonymousState | null): state is AnonymousState {
  return Boolean(
    state &&
      typeof state.id === "string" &&
      typeof state.expiresAt === "string" &&
      Array.isArray(state.documents) &&
      Array.isArray(state.analyses) &&
      Array.isArray(state.messages) &&
      Array.isArray(state.usage),
  );
}

async function readState(tokenHash: string): Promise<AnonymousState | null> {
  const raw = await command<string | null>(["GET", sessionKey(tokenHash)]);
  if (typeof raw !== "string") return null;

  let parsed: AnonymousState;
  try {
    parsed = JSON.parse(raw) as AnonymousState;
  } catch {
    await command(["DEL", sessionKey(tokenHash)]).catch(() => undefined);
    return null;
  }
  if (!validState(parsed)) {
    await command(["DEL", sessionKey(tokenHash)]).catch(() => undefined);
    return null;
  }
  if (Date.parse(parsed.expiresAt) <= Date.now()) {
    await command(["DEL", sessionKey(tokenHash)]).catch(() => undefined);
    return null;
  }
  return parsed;
}

async function writeState(state: AnonymousState) {
  const remaining = Math.ceil((Date.parse(state.expiresAt) - Date.now()) / 1000);
  const ttl = Math.max(1, Math.min(remaining, SESSION_TTL_SECONDS));
  await command([
    "SET",
    sessionKey(state.tokenHash),
    JSON.stringify(state),
    "EX",
    String(ttl),
  ]);
}

/** Cross-instance lock so usage limits cannot be raced between serverless functions. */
async function withLock<T>(tokenHash: string, task: () => Promise<T>): Promise<T> {
  const key = `${LOCK_PREFIX}${tokenHash}`;
  const holder = randomUUID();
  const deadline = Date.now() + 2500;
  let acquired = false;

  while (Date.now() < deadline) {
    const result = await command<string | null>(["SET", key, holder, "NX", "PX", "10000"]);
    if (result === "OK") {
      acquired = true;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 40 + Math.random() * 40));
  }

  try {
    return await task();
  } finally {
    if (acquired) {
      await command(["EVAL", RELEASE_LOCK, "1", key, holder]).catch(() => undefined);
    }
  }
}

export async function createSession(tokenHash: string): Promise<AnonymousState> {
  return withLock(tokenHash, async () => {
    const existing = await readState(tokenHash);
    if (existing) return existing;

    const now = new Date();
    const state: AnonymousState = {
      id: randomUUID(),
      tokenHash,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString(),
      lastSeenAt: now.toISOString(),
      documents: [],
      analyses: [],
      messages: [],
      usage: [],
    };
    await writeState(state);
    return state;
  });
}

export async function loadSession(tokenHash: string): Promise<AnonymousState | null> {
  return withLock(tokenHash, async () => {
    const state = await readState(tokenHash);
    if (!state) return null;
    state.lastSeenAt = new Date().toISOString();
    await writeState(state);
    return state;
  });
}

export async function mutateSession<T>(
  tokenHash: string,
  task: (state: AnonymousState) => T | Promise<T>,
): Promise<T | null> {
  return withLock(tokenHash, async () => {
    const state = await readState(tokenHash);
    if (!state) return null;
    const result = await task(state);
    state.lastSeenAt = new Date().toISOString();
    await writeState(state);
    return result;
  });
}

export async function destroySession(tokenHash: string): Promise<boolean> {
  const deleted = await command<number>(["DEL", sessionKey(tokenHash)]);
  return deleted === 1;
}
