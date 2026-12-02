import test from "node:test";
import assert from "node:assert/strict";
import { replySchema, processReplyRequest } from "../src/lib/messages.ts";

const request = (body: unknown) => new Request("https://portfolio.example/api/messages/abc/replies", { method: "POST", headers: { "Content-Type": "application/json" }, body: typeof body === "string" ? body : JSON.stringify(body) });
const store = {
  messageExists: async (id: string) => id === "message-1",
  createReply: async (messageId: string, body: string) => ({ id: "reply-1", author: "Admin", body, createdAt: new Date().toISOString(), messageId }),
};

test("reply schema trims input and rejects blank, short and oversized replies", () => {
  const parsed = replySchema.parse({ body: "  Thanks for reaching out!  " });
  assert.equal(parsed.body, "Thanks for reaching out!");
  for (const bad of [{ body: "  " }, { body: "a" }, { body: "a".repeat(2001) }, {}, { body: 42 }, null]) assert.equal(replySchema.safeParse(bad).success, false);
});

test("valid replies are stored with 201 and invalid ones never reach the store", async () => {
  let created: { messageId: string; body: string } | undefined;
  const ok = await processReplyRequest(request({ body: "  Thanks for your message!  " }), "message-1", {
    ...store,
    createReply: async (messageId, body) => { created = { messageId, body }; return { id: "reply-1", messageId, body }; },
  });
  assert.equal(ok.status, 201);
  assert.deepEqual(created, { messageId: "message-1", body: "Thanks for your message!" });
  let writes = 0;
  const countWrites = { ...store, createReply: async () => { writes++; } };
  for (const bad of [{ body: "x" }, { body: "a".repeat(2001) }, "not json", { }]) {
    const response = await processReplyRequest(request(bad), "message-1", countWrites);
    assert.equal(response.status, 400);
  }
  assert.equal(writes, 0);
});

test("replies to unknown messages are rejected without saving", async () => {
  let wrote = false;
  const response = await processReplyRequest(request({ body: "A valid reply body." }), "missing-message", {
    ...store,
    createReply: async () => { wrote = true; },
  });
  assert.equal(response.status, 404);
  assert.equal(wrote, false);
  assert.equal((await response.json()).error, "message_not_found");
});

test("storage failures never report success and other methods are rejected", async () => {
  const failing = { ...store, createReply: async () => { throw new Error("database offline"); } };
  const response = await processReplyRequest(request({ body: "A valid reply body." }), "message-1", failing);
  assert.equal(response.status, 503);
  assert.equal((await response.json()).ok, false);
  const get = new Request("https://portfolio.example/api/messages/abc/replies", { method: "GET" });
  assert.equal((await processReplyRequest(get, "message-1", store)).status, 405);
});
