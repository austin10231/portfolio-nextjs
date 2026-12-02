import { processContactRequest } from "@/lib/contact";
import { saveContactSubmissionToDb } from "@/lib/contact-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Validated submissions are persisted in PostgreSQL (Prisma), then optionally emailed. */
export async function POST(request: Request) {
  return processContactRequest(request, { saveSubmission: saveContactSubmissionToDb, endpoint: process.env.CONTACT_FORM_ENDPOINT });
}
