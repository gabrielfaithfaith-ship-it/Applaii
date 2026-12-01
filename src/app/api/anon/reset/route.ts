import { rejectCrossOrigin, rejectMissingSessionStore } from "@/lib/anonymous/http";
import { clearSession } from "@/lib/anonymous/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request) ?? rejectMissingSessionStore();
  if (blocked) return blocked;
  await clearSession();
  return Response.json({ ok: true });
}
