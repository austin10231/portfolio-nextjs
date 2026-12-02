import { z } from "zod";

export const replySchema = z.object({
  body: z.string().trim().min(2, "reply_length").max(2000, "reply_length"),
});

/** How the API reads message existence and stores replies (see messages-db.ts). */
export type ReplyStore = {
  messageExists: (messageId: string) => Promise<boolean>;
  createReply: (messageId: string, body: string) => Promise<unknown>;
};

/**
 * Handles POST /api/messages/[id]/replies: validates the reply body, rejects
 * unknown messages and stores valid replies. Exported so tests exercise the
 * same code path as the deployed Route Handler.
 */
export async function processReplyRequest(request: Request, messageId: string, store: ReplyStore): Promise<Response> {
  const json = (body: object, status: number) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  let payload: unknown;
  try { payload = JSON.parse(await request.text()); }
  catch { return json({ ok: false, error: "invalid_json" }, 400); }
  const parsed = replySchema.safeParse(payload);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0] ?? "form")] ??= "reply_length";
    return json({ ok: false, error: "validation_failed", errors }, 400);
  }
  if (!(await store.messageExists(messageId))) return json({ ok: false, error: "message_not_found" }, 404);
  try {
    const reply = await store.createReply(messageId, parsed.data.body);
    return json({ ok: true, reply }, 201);
  } catch {
    return json({ ok: false, error: "reply_not_saved" }, 503);
  }
}
