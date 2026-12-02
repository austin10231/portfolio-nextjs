import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, adminSecrets, verifySessionToken } from "@/lib/admin-auth";
import { listMessages } from "@/lib/messages-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Admin-only: every saved message with its visitor and replies. */
export async function GET() {
  const secrets = adminSecrets();
  const session = await cookies();
  const authorized = secrets ? verifySessionToken(session.get(ADMIN_SESSION_COOKIE)?.value, secrets) : false;
  if (!authorized) return Response.json({ ok: false, error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  try {
    const messages = await listMessages();
    return Response.json({ ok: true, messages }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false, error: "database_unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
