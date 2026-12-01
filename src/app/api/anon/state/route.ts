import { sessionSnapshot } from "@/lib/anonymous/actions";
import { resolveSession } from "@/lib/anonymous/session";

export const runtime = "nodejs";

export async function GET() {
  const { tokenHash } = await resolveSession();
  const snapshot = await sessionSnapshot(tokenHash);
  if (!snapshot) return Response.json({ documents: [], analyses: [], messages: [], remaining: null });
  return Response.json(snapshot);
}
