import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, adminSecrets, verifySessionToken } from "@/lib/admin-auth";
import { processReplyRequest } from "@/lib/messages";
import { prismaReplyStore } from "@/lib/messages-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

/** Admin-only: add a reply to one message. */
export async function POST(request: Request, context: Context) {
  const secrets = adminSecrets();
  const session = await cookies();
  const authorized = secrets ? verifySessionToken(session.get(ADMIN_SESSION_COOKIE)?.value, secrets) : false;
  if (!authorized) return Response.json({ ok: false, error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const { id } = await context.params;
  return processReplyRequest(request, id, prismaReplyStore);
}
