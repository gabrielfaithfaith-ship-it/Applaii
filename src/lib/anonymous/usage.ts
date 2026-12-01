import "server-only";

import { mutateSession } from "./fs-store";
import { ANON_LIMITS, remainingFor, type AnonymousState, type Remaining, type ToolId } from "./types";

export type UsageDecision =
  | { allowed: true; reason: "consumed" | "already_consumed"; remaining: Remaining }
  | { allowed: false; reason: "limit_reached" | "session_expired"; remaining: Remaining };

/**
 * Atomically reserve one use. `requestId` makes retries of the same request
 * idempotent, and failed work releases its reservation with `releaseUsage`.
 */
export async function consumeUsage(
  tokenHash: string,
  tool: ToolId,
  requestId: string,
): Promise<UsageDecision> {
  const state = await mutateSession(tokenHash, (current): UsageDecision => {
    const existing = current.usage.some(
      (event) => event.tool === tool && event.requestId === requestId,
    );
    if (existing) {
      return { allowed: true, reason: "already_consumed", remaining: remainingFor(current) };
    }
    const used = current.usage.filter((event) => event.tool === tool).length;
    if (used >= ANON_LIMITS[tool]) {
      return { allowed: false, reason: "limit_reached", remaining: remainingFor(current) };
    }
    current.usage.push({ tool, requestId, createdAt: new Date().toISOString() });
    return { allowed: true, reason: "consumed", remaining: remainingFor(current) };
  });

  if (!state) {
    const empty = {} as Remaining;
    for (const key of Object.keys(ANON_LIMITS) as ToolId[]) empty[key] = ANON_LIMITS[key];
    return { allowed: false, reason: "session_expired", remaining: empty };
  }
  return state;
}

export async function releaseUsage(tokenHash: string, requestId: string) {
  await mutateSession(tokenHash, (state: AnonymousState) => {
    state.usage = state.usage.filter((event) => event.requestId !== requestId);
  });
}

export async function getRemaining(tokenHash: string): Promise<Remaining | null> {
  const state = await mutateSession(tokenHash, (current) => remainingFor(current));
  return state;
}
