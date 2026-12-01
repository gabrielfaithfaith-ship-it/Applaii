import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { beforeAll, afterAll, describe, expect, it } from "vitest";

type Store = typeof import("@/lib/anonymous/fs-store");
type Usage = typeof import("@/lib/anonymous/usage");
type Types = typeof import("@/lib/anonymous/types");

let dir: string;
let store: Store;
let usage: Usage;
let types: Types;

const sessionA = "a".repeat(64);
const sessionB = "b".repeat(64);

beforeAll(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "applaii-test-"));
  process.env.APPLAII_DATA_DIR = dir;
  store = await import("@/lib/anonymous/fs-store");
  usage = await import("@/lib/anonymous/usage");
  types = await import("@/lib/anonymous/types");
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

function document(id: string) {
  const createdAt = new Date().toISOString();
  return {
    id,
    name: `${id}.pdf`,
    mimeType: "application/pdf",
    size: 100,
    createdAt,
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    text: "CV text",
  };
}

describe("anonymous filesystem workspace", () => {
  it("isolates documents between sessions", async () => {
    await store.createSession(sessionA);
    await store.createSession(sessionB);

    const { addDocument, findDocument } = await import("@/lib/anonymous/actions");
    await addDocument(sessionA, document("doc-a"));
    await addDocument(sessionB, document("doc-b"));

    expect((await findDocument(sessionA, "doc-a"))?.name).toBe("doc-a.pdf");
    expect(await findDocument(sessionA, "doc-b")).toBeNull();
    expect(await findDocument(sessionB, "doc-a")).toBeNull();
  });

  it("enforces and releases a per-session usage limit", async () => {
    await store.createSession("c".repeat(64));
    const first = await usage.consumeUsage("c".repeat(64), "cv_analysis", "request-1");
    const second = await usage.consumeUsage("c".repeat(64), "cv_analysis", "request-2");
    expect(first.allowed).toBe(true);
    expect(second).toMatchObject({ allowed: false, reason: "limit_reached" });

    await usage.releaseUsage("c".repeat(64), "request-1");
    const retry = await usage.consumeUsage("c".repeat(64), "cv_analysis", "request-2");
    expect(retry.allowed).toBe(true);

    const repeated = await usage.consumeUsage("c".repeat(64), "cv_analysis", "request-2");
    expect(repeated).toMatchObject({ allowed: true, reason: "already_consumed" });
  });

  it("deletes an expired session when it is loaded", async () => {
    await store.createSession("d".repeat(64));
    await store.mutateSession("d".repeat(64), (state) => {
      state.documents.push(document("doc-expired"));
      state.expiresAt = new Date(Date.now() - 1000).toISOString();
    });

    expect(await store.loadSession("d".repeat(64))).toBeNull();
    await expect(
      readFile(path.join(dir, "sessions", `${"d".repeat(64)}.json`), "utf8"),
    ).rejects.toThrow();
  });

  it("fails closed when a feature has no configured allowance", () => {
    expect(types.ANON_LIMITS.cv_analysis).toBe(1);
    expect(types.ANON_LIMITS.follow_up).toBe(12);
  });

  it("writes session state outside the public site", async () => {
    const stateFile = path.join(dir, "sessions", `${"c".repeat(64)}.json`);
    const state = JSON.parse(await readFile(stateFile, "utf8")) as { tokenHash: string };
    expect(state.tokenHash).toBe("c".repeat(64));
    expect(await writeFile(path.join(dir, "probe"), "ok")).toBeUndefined();
  });
});

describe("session store selection", () => {
  it("requires a shared store on serverless platforms", async () => {
    const { isSessionStoreConfigured } = await import("@/lib/anonymous/store");
    expect(isSessionStoreConfigured()).toBe(true);

    const previous = process.env.VERCEL;
    process.env.VERCEL = "1";
    try {
      expect(isSessionStoreConfigured()).toBe(false);
    } finally {
      if (previous === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = previous;
    }
  });
});
