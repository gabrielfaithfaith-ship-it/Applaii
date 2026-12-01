import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { createSession, destroySession, loadSession } from "./fs-store";
import { SESSION_TTL_SECONDS, type AnonymousState } from "./types";

const COOKIE_NAME = "applaii_session";
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function validToken(value: string | undefined): value is string {
  return Boolean(value && TOKEN_PATTERN.test(value));
}

export type ResolvedSession = {
  state: AnonymousState;
  tokenHash: string;
  isNew: boolean;
};

/** Read the HttpOnly session cookie or create a new isolated temporary session. */
export async function resolveSession(): Promise<ResolvedSession> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(COOKIE_NAME)?.value;

  if (validToken(raw)) {
    const tokenHash = hashSessionToken(raw);
    const state = await loadSession(tokenHash);
    if (state) return { state, tokenHash, isNew: false };
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const state = await createSession(tokenHash);
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return { state, tokenHash, isNew: true };
}

export async function clearSession() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(COOKIE_NAME)?.value;
  if (validToken(raw)) await destroySession(hashSessionToken(raw));
  cookieStore.delete(COOKIE_NAME);
}
