import { db } from "./db";

/** Newest messages first; each message carries its visitor and oldest-first replies. */
export async function listMessages() {
  return db.message.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      visitor: true,
      replies: { orderBy: { createdAt: "asc" } },
    },
  });
}

export type MessageWithRelations = Awaited<ReturnType<typeof listMessages>>[number];

/** Prisma-backed ReplyStore used by the replies API route. */
export const prismaReplyStore = {
  messageExists: (messageId: string) => db.message.findUnique({ where: { id: messageId } }).then(Boolean),
  createReply: (messageId: string, body: string) =>
    db.reply.create({ data: { author: "Admin", body, messageId } }).then(reply => ({
      id: reply.id,
      author: reply.author,
      body: reply.body,
      createdAt: reply.createdAt.toISOString(),
    })),
};
