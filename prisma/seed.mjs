// Seed data for Assignment 3: two visitors, three messages and two replies.
// Safe to run repeatedly: upserts by unique email, message ID and reply ID.
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const visitors = [
  { name: "Ada Lovelace", email: "ada@example.com" },
  { name: "Grace Hopper", email: "grace@example.com" },
];

const messages = [
  { id: "seed-message-ada-1", email: "ada@example.com", body: "Hello! I really enjoyed your portfolio and would love to discuss your Smart Parking project." },
  { id: "seed-message-ada-2", email: "ada@example.com", body: "Following up: could you share how you built the bilingual theme switcher?" },
  { id: "seed-message-grace-1", email: "grace@example.com", body: "Great work! Your grocery store project looks impressive. Are the sources available?" },
];

const replies = [
  { id: "seed-reply-1", messageId: "seed-message-ada-1", body: "Thank you! The Smart Parking gallery and a short write-up are on the projects page." },
  { id: "seed-reply-2", messageId: "seed-message-grace-1", body: "Thanks for reaching out — the repo link is on the project detail page." },
];

for (const { name, email } of visitors) {
  await db.visitor.upsert({ where: { email }, update: {}, create: { name, email } });
}
for (const { id, email, body } of messages) {
  const visitor = await db.visitor.findUnique({ where: { email } });
  await db.message.upsert({
    where: { id },
    update: {},
    create: { id, body, visitorId: visitor.id },
  });
}
for (const { id, messageId, body } of replies) {
  await db.reply.upsert({
    where: { id },
    update: {},
    create: { id, body, author: "Admin", messageId },
  });
}

const counts = {
  visitors: await db.visitor.count(),
  messages: await db.message.count(),
  replies: await db.reply.count(),
};
console.log(`Seed complete: ${counts.visitors} visitors, ${counts.messages} messages, ${counts.replies} replies.`);
await db.$disconnect();
