import { sessionSnapshot } from "@/lib/anonymous/actions";
import { rejectMissingSessionStore } from "@/lib/anonymous/http";
import { resolveSession } from "@/lib/anonymous/session";

export const runtime = "nodejs";

export async function GET() {
  const blocked = rejectMissingSessionStore();
  if (blocked) return blocked;

  const { tokenHash } = await resolveSession();
  const snapshot = await sessionSnapshot(tokenHash);
  if (!snapshot) return Response.json({ documents: [], analyses: [], messages: [], remaining: null });
  return Response.json(snapshot);
}
