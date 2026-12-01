import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  SESSION_TTL_SECONDS,
  type AnonymousState,
  type StoredDocument,
} from "./types";

const root = path.resolve(
  /* turbopackIgnore: true */
  process.env.APPLAII_DATA_DIR ?? path.join(os.tmpdir(), "applaii-anonymous"),
);
const sessionsDir = path.join(root, "sessions");
const documentsDir = path.join(root, "documents");

const locks = new Map<string, Promise<void>>();

async function withLock<T>(key: string, task: () => Promise<T>): Promise<T> {
  const previous = locks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  locks.set(key, current);
  await previous;
  try {
    return await task();
  } finally {
    release();
    if (locks.get(key) === current) locks.delete(key);
  }
}

async function ensureDirs() {
  await mkdir(sessionsDir, { recursive: true, mode: 0o700 });
  await mkdir(documentsDir, { recursive: true, mode: 0o700 });
}

function statePath(tokenHash: string) {
  return path.join(sessionsDir, `${tokenHash}.json`);
}

function documentPath(storageName: string) {
  return path.join(documentsDir, storageName);
}

async function readState(tokenHash: string): Promise<AnonymousState | null> {
  await ensureDirs();
  try {
    const raw = await readFile(statePath(tokenHash), "utf8");
    const state = JSON.parse(raw) as AnonymousState;
    if (
      !state ||
      typeof state.id !== "string" ||
      typeof state.expiresAt !== "string" ||
      !Array.isArray(state.documents) ||
      !Array.isArray(state.analyses) ||
      !Array.isArray(state.messages) ||
      !Array.isArray(state.usage)
    ) {
      return null;
    }
    if (Date.parse(state.expiresAt) <= Date.now()) {
      await destroyState(state);
      return null;
    }
    return state;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    return null;
  }
}

async function writeState(state: AnonymousState) {
  await ensureDirs();
  const target = statePath(state.tokenHash);
  const temp = `${target}.${randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify(state), { mode: 0o600 });
  await rename(temp, target);
}

async function destroyState(state: AnonymousState) {
  await Promise.all(
    state.documents.map((document) =>
      rm(documentPath(document.storageName), { force: true }).catch(() => undefined),
    ),
  );
  await rm(statePath(state.tokenHash), { force: true }).catch(() => undefined);
}

async function cleanupExpired() {
  await ensureDirs();
  const files = await readdir(sessionsDir);
  await Promise.all(
    files
      .filter((file) => file.endsWith(".json"))
      .map(async (file) => {
        try {
          const state = JSON.parse(await readFile(path.join(sessionsDir, file), "utf8")) as AnonymousState;
          if (state && Date.parse(state.expiresAt) <= Date.now()) await destroyState(state);
        } catch {
          // A corrupt session file is ignored; it holds no reachable document bytes.
        }
      }),
  );
}

export async function createSession(tokenHash: string): Promise<AnonymousState> {
  await ensureDirs();
  const now = new Date();
  return withLock(tokenHash, async () => {
    await cleanupExpired();
    const existing = await readState(tokenHash);
    if (existing) return existing;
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
    await cleanupExpired();
    const state = await readState(tokenHash);
    if (!state) return null;
    state.lastSeenAt = new Date().toISOString();
    await writeState(state);
    return state;
  });
}

/** Serialise all mutations for one session so usage limits cannot be raced. */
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
  return withLock(tokenHash, async () => {
    const state = await readState(tokenHash);
    if (state) await destroyState(state);
    return Boolean(state);
  });
}

export async function writeDocumentBytes(storageName: string, bytes: Uint8Array) {
  await ensureDirs();
  await writeFile(documentPath(storageName), bytes, { mode: 0o600 });
}

export async function readDocumentBytes(storageName: string) {
  await ensureDirs();
  return readFile(documentPath(storageName));
}

export async function deleteDocumentBytes(storageName: string) {
  await rm(documentPath(storageName), { force: true });
}

export function sessionExpiry(state: AnonymousState) {
  return state.expiresAt;
}

export function documentForSession(state: AnonymousState, documentId: string) {
  return state.documents.find((document) => document.id === documentId) as StoredDocument | undefined;
}
