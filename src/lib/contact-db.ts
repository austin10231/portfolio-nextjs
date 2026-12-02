import type { ContactSubmission, SaveSubmission } from "./contact";
import { db } from "./db";

/**
 * Assignment 3 storage adapter: saves every validated contact submission to
 * PostgreSQL through Prisma. Each visitor is stored once (matched by email)
 * and their messages are linked through the Message.visitorId foreign key.
 */
export const saveContactSubmissionToDb: SaveSubmission = async (submission: ContactSubmission) => {
  const visitor = await db.visitor.upsert({
    where: { email: submission.email },
    update: {},
    create: { name: submission.name, email: submission.email },
  });
  await db.message.create({
    data: { id: submission.id, body: submission.message, createdAt: new Date(submission.createdAt), visitorId: visitor.id },
  });
};
