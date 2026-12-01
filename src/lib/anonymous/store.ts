import "server-only";

import * as fsStore from "./fs-store";
import { isRedisConfigured, createSession as redisCreate, destroySession as redisDestroy, loadSession as redisLoad, mutateSession as redisMutate } from "./redis-store";
import type { AnonymousState } from "./types";

type SessionStore = {
  createSession(tokenHash: string): Promise<AnonymousState>;
  loadSession(tokenHash: string): Promise<AnonymousState | null>;
  mutateSession<T>(
    tokenHash: string,
    task: (state: AnonymousState) => T | Promise<T>,
  ): Promise<T | null>;
  destroySession(tokenHash: string): Promise<boolean>;
};

const redisStore: SessionStore = {
  createSession: redisCreate,
  loadSession: redisLoad,
  mutateSession: redisMutate,
  destroySession: redisDestroy,
};

const filesystemStore: SessionStore = {
  createSession: fsStore.createSession,
  loadSession: fsStore.loadSession,
  mutateSession: fsStore.mutateSession,
  destroySession: fsStore.destroySession,
};

/**
 * Serverless platforms give each function an isolated, temporary filesystem, so
 * sessions must live in a shared store. Local development keeps using the
 * filesystem adapter when no Redis configuration is present.
 */
export function isSessionStoreConfigured() {
  return isRedisConfigured() || process.env.VERCEL !== "1";
}

function active(): SessionStore {
  return isRedisConfigured() ? redisStore : filesystemStore;
}

export function createSession(tokenHash: string) {
  return active().createSession(tokenHash);
}

export function loadSession(tokenHash: string) {
  return active().loadSession(tokenHash);
}

export function mutateSession<T>(
  tokenHash: string,
  task: (state: AnonymousState) => T | Promise<T>,
) {
  return active().mutateSession(tokenHash, task);
}

export function destroySession(tokenHash: string) {
  return active().destroySession(tokenHash);
}
