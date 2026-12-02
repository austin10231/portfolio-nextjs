# AI Prompt History — Assignment 3 (PostgreSQL + Prisma + Docker Compose)

Project: **portfolio-nextjs** (SCU ISBA 2438, Assignment 3 continuation of the Midterm portfolio)
Date: **December 2, 2026**
AI tool: **Viber** (coding assistant, model `viber-1`), used interactively in a CLI session.
Branch: `test-new-function`

This document records the actual prompts from this session and the actual work performed in response. Nothing below is invented; where the assistant made a mistake and revised, the mistake is listed.

---

## Session start — state found by the assistant

Before any code was written, the assistant explored the workspace and reported:

- The workspace `ISBA2438/` contains three sibling projects: `grocery-store`, `isba2438-portfolio`, and `portfolio-nextjs`.
- `portfolio-nextjs` was identified as the Midterm portfolio (its README documents "Assignment 2: Portfolio Website" plus "Midterm update" sections) and contains the Contact Me pages (`/contact-me`, `/contact`, `/contact-me-server-form`) and the password-protected `/admin` dashboard.
- **No existing Docker setup existed** in any sibling project, although the user's prompt referenced one. The assistant reported this and created the Docker setup from scratch rather than pretending one existed.
- Docker Desktop was installed but the daemon was not running; the assistant started it (`open -a Docker`) and confirmed daemon 29.2.1, Docker Compose v5.0.2.
- Relevant existing code was read before editing: `src/lib/contact.ts` (Zod schema + `processContactRequest` with an injected `saveSubmission` service), `src/lib/contact-storage.ts` (Vercel Blob writer), `src/lib/contact-admin.ts` (Blob reader), `src/lib/admin-auth.ts` (HMAC session cookies), `src/app/admin/page.tsx` + `actions.ts`, `src/lib/notes.ts`, `src/components/contact-form.tsx`, `src/data/translations.json`, and the Next.js 16 route-handler conventions (async `params`) taken from `src/app/api/notes/[id]/route.ts`.

---

## Prompt 1 (verbatim)

> Continue developing my existing Midterm portfolio website for Assignment 3. Use the existing codebase and Docker setup. Keep the current design, pages, and functionality. Do not rebuild the website or add unnecessary features.
>
> Please implement the following:
>
> 1. Add PostgreSQL using Docker Compose and use Prisma as the ORM.
> 2. Create three related database models: Visitor, Message, and Reply, with proper foreign keys and relationships.
> 3. Connect the existing Contact Me and Admin pages to the database through API endpoints. Allow visitors to submit messages and administrators to view messages and add replies.
> 4. Retrieve and display saved records with their related data. Validate inputs and reject invalid submissions without saving them.
> 5. Include Prisma migrations and seed data covering all three models.
> 6. Configure a persistent database volume so that data survives container restarts.
> 7. Update the README with setup instructions, environment variables, local URLs, migration commands, seed commands, and testing instructions.
>
> Keep the implementation simple and easy to understand. Work incrementally, test each step, and fix any errors. Make sure the application and database run together locally using Docker Compose.
>
> After completion, summarize the changes, explain the database relationships, and provide simple instructions for verifying all the implemented features.

### Work performed

1. **Dependencies:** installed `@prisma/client@^6` and `prisma@^6` (Prisma 6.19.3). Prisma 6 was chosen over the newer Prisma 7 for stability and the classic, simplest-to-explain setup. npm reported pre-existing `EBADENGINE` warnings (local Node 26 vs the project's `engines: 24.x`) — unrelated to this work, left as is.
2. **Schema:** wrote `prisma/schema.prisma` with PostgreSQL datasource and three models. A first draft linked `Reply` to *both* `Message` and `Visitor`; the assistant revised this before running any migration because "the admin is not a Visitor" — the final model is `Visitor 1─∞ Message 1─∞ Reply` with `Reply.author` as a plain string.
3. **Environment:** created `.env` (local dev: `DATABASE_URL` on `localhost:5433`, `ADMIN_PASSWORD=admin-password`, empty `CONTACT_FORM_ENDPOINT`) and extended `.env.example` with placeholders only. `.env*` was already gitignored.
4. **Port conflict (issue #1):** `docker compose up db` failed — host port 5432 was already bound by an unrelated local Airflow stack (`airflow-docker-postgres-1`). Fixed by publishing the course database on host port **5433** (`5433:5432` in `docker-compose.yml`) and updating `.env`/`.env.example` accordingly, with a comment explaining why.
5. **Prisma access:** created `src/lib/db.ts` (per-process PrismaClient singleton) and `src/lib/contact-db.ts` (storage adapter: upsert Visitor by unique email, then create the linked Message). A stray `export { randomUUID }` accidentally left in the first draft was removed immediately.
6. **API rewiring:** rewrote `src/app/api/contact/route.ts` to pass the Prisma-backed `saveContactSubmissionToDb` into the untouched, already-tested `processContactRequest` (same Zod validation, same Formspree-optional email step, same 400/403/405/413/415/503 semantics). Validation happens strictly before persistence, so invalid submissions are never saved.
7. **Messages/Replies API:** created `src/lib/messages.ts`, `src/lib/messages-db.ts` (`listMessages` with `include: { visitor, replies }`), `GET /api/messages` and `POST /api/messages/[id]/replies`, both guarded by the existing HMAC admin session cookie (401 when absent).
8. **Admin UI:** rewrote `src/app/admin/page.tsx` to read from the database instead of Vercel Blob, added a "Replies" column listing each reply (author, date) and a per-message `AdminReplyForm` client component posting to the replies endpoint with `router.refresh()`. Added en/zh translation keys (`admin_th_replies`, `admin_reply_*`, updated `admin_page_intro` and count label) and CSS (`cell-replies`, `admin-reply-list`, etc.) consistent with the existing admin table styling.

   **Issue #2 (test failure, fixed):** the first version of `src/lib/messages.ts` imported `./db` (extensionless). Next.js resolves this, but the project's plain-Node test runner (`node --experimental-strip-types --test`) failed with `ERR_MODULE_NOT_FOUND`. Fixed by following the codebase's existing split: pure logic in `messages.ts` (schema + `processReplyRequest` with an injected `ReplyStore`) and all Prisma access in `messages-db.ts` — mirroring `contact.ts` / `contact-db.ts`.
9. **Migration & seed:** `npx prisma migrate dev --name init` produced and applied `prisma/migrations/20261202141808_init/migration.sql`. Wrote idempotent `prisma/seed.mjs` (2 visitors, 3 messages, 2 replies via upserts) and registered it under `package.json` → `"prisma": { "seed": ... }`. Ran it twice to confirm idempotency. (Prisma printed a deprecation notice for `package.json#prisma`; accepted for simplicity on Prisma 6.)
10. **Docker:** created `Dockerfile` (node:24-alpine + `openssl` for the Prisma engine, `npm ci`, `prisma generate`, placeholder `DATABASE_URL` for `next build`, `CMD` = `prisma migrate deploy && prisma db seed && next start`), `.dockerignore` (excludes `node_modules`, `.next`, `.git`, `.env*`, docs, tests), and `docker-compose.yml` (`db` with healthcheck and named volume `portfolio-db-data`; `web` with `depends_on: service_healthy`, `DATABASE_URL` host `db:5432`, local dev `ADMIN_PASSWORD`).
11. **Verification against the running stack:** `docker compose up --build -d`; logs confirmed migrations applied and seed ran. `npm run check:http` passed **93** checks; its only failure was `GET /api/notes → 200` because the `/notes` feature still uses Vercel Blob and the container intentionally has no Blob credential — identified as out of Assignment 3 scope, not a regression. A throwaway verification script (written to the OS temp cache, **not committed**) exercised 13 database-flow checks: valid submission 200 "saved", invalid submission 400 with three field errors and no submission ID, anonymous 401 on both new endpoints, real admin login via the server action, `GET /api/messages` 200 with visitor + replies, reply 201, invalid reply 400, unknown message 404, and authenticated `/admin` HTML showing messages, replies and reply forms. All 13 passed.
12. **Persistence test:** `docker compose down && docker compose up -d` (full container recreation) — all rows survived on the named volume; `psql` counts confirmed no seed duplication.
13. **Tests added:** `tests/messages.test.ts` (reply schema boundaries; invalid replies never reach the store; 404 for unknown messages without saving; 503 on storage failure; 405 for wrong method). Suite grew 39 → **43 tests, all passing**; `npm run typecheck` and `npm run build` clean (new routes visible in the build output).
14. **README:** rewrote install/run (Docker Compose quick start + host-dev variant), environment-variable table, new "Assignment 3: PostgreSQL + Prisma" section (data model, endpoint table, migration/seed commands, manual verification steps), updated routes/structure tables and the Vercel deploy note.

### Assistant's summary to the user (delivered)

Changes list, the relationship explanation `Visitor 1─∞ Message 1─∞ Reply` (repeat emails reuse the same visitor), the port-5433 note, and a 7-step manual verification procedure.

---

## Prompt 2 (verbatim)

> Please perform a final audit against every Assignment 3 requirement and the grading rubric. Verify that all functionality works through Docker Compose and that database persistence works after restarting the containers.
>
> Ensure that no secrets or real credentials are committed, and preserve the existing website design and functionality.
>
> If everything passes, commit and push all changes to GitHub. Provide the repository URL, final commit SHA, and exact instructions for verifying the assignment.

### Audit performed (all against the seven requirements from Prompt 1; no separate rubric file was provided in the conversation)

- **Requirements checklist:** all seven verified with concrete evidence (service co-start with healthcheck; FK relationships exercised via API responses; endpoints + validation; related-data display; migration + seed covering all models; named volume with a survival test; README sections).
- **Full rebuild:** `docker compose down` → `docker compose up --build -d` (fresh image build), app ready, logs again confirmed migration + idempotent seed.
- **Flow re-verification:** the 13-check database script: **13/13 PASS**.
- **Persistence probe:** inserted a uniquely identifiable message (`PROBE-20261202-AUDIT…`) through the public API, then fully recreated both containers. The probe row survived (counts: 4 visitors, 6 messages, 4 replies); `docker volume inspect` confirmed the named volume.
- **Design/functionality preservation:** `npm run check:http` **93 PASS** (pages, form fields, redirects, 404s, validation), `npm run check:admin` **11 PASS** (login, cookie flags, tamper rejection, sign-out), `npm run typecheck` **PASS**, unit tests **43/43**. The only known gap remained the notes-API Blob credential in Docker (pre-existing, out of scope).
- **Secrets audit:** `git check-ignore` confirmed `.env`, `.env.local`, `.vercel` are ignored; the only tracked env file is `.env.example` with placeholders; `git log --all` showed env files were never committed historically; a repo-wide scan for Blob tokens/JWTs/private keys over files slated for commit found nothing; `docker-compose.yml` contains local-dev defaults only (`portfolio`/`portfolio`, `ADMIN_PASSWORD=admin-password`) — no real credentials.
- **Commit & push (explicitly requested):** `git add -A` → commit `6d29e20` — *"feat: Assignment 3 PostgreSQL + Prisma — Visitor/Message/Reply models, DB-backed contact and admin, Docker Compose with persistent volume"* (23 files, +1,056/−53) → pushed to `origin/test-new-function`. A post-commit scan of tracked files re-confirmed no secrets.

Reported to the user: repository URL https://github.com/austin10231/portfolio-nextjs, commit SHA `6d29e20`, branch `test-new-function`, and the from-scratch verification steps.

---

## Prompt 3 (verbatim)

> Please also create an AI_PROMPT_HISTORY.md file documenting our actual development process, including the original prompts, design decisions, code reviews, issues encountered, revisions, and testing results.
>
> Use only actual conversation history and development activities. Do not fabricate any prompts or interactions.
>
> Include this file in the final GitHub commit and push.

### Work performed

Created this file (`AI_PROMPT_HISTORY.md`) at the repository root using only the three verbatim prompts above and the actual session activities; then committed and pushed it to `origin/test-new-function` per the project's push workflow.

---

## Design decisions (actual, with reasons)

| Decision | Reason |
| --- | --- |
| Prisma 6 instead of Prisma 7 | Stability and the classic, simplest-to-teach setup; Prisma 7 was available but younger. |
| `Visitor 1─∞ Message 1─∞ Reply` (Reply has `author` string, no FK to Visitor) | First draft linked Reply→Visitor; revised because the admin is not a visitor. Two FKs across three related models satisfies the requirement with clean semantics. |
| Keep `processContactRequest` untouched; swap only the storage adapter | The existing Zod validation, status-code semantics and injected-service tests all keep working — smallest possible diff. |
| Pure lib + DB adapter file split (`messages.ts` / `messages-db.ts`) | Required by the plain-Node test runner (extensionless-import resolution) and matches the existing `contact.ts` / `contact-db.ts` pattern. |
| Keep Vercel Blob modules and their tests in place | Preserves Assignment 2 evidence; only the live contact/admin flow moved to PostgreSQL. `/notes` intentionally remains Blob-backed (out of scope). |
| Host port 5433 for PostgreSQL | 5432 occupied by an unrelated local Airflow stack; documented in `.env.example` and the README. |
| Migrate + seed on every container start | `migrate deploy` and the idempotent seed are safe to re-run, so `docker compose up` always yields a working, populated database. |
| Admin API endpoints reuse the existing HMAC session cookie | No second authentication mechanism; 401 for anonymous calls. |

## Issues encountered and revisions (complete list)

1. Docker daemon not running at session start → started Docker Desktop.
2. No existing Docker setup despite the user's mention → reported, then created Dockerfile/.dockerignore/compose.
3. Host port 5432 conflict (Airflow stack) → moved to 5433.
4. Stray `export { randomUUID }` in first `contact-db.ts` draft → removed.
5. First Reply model had an unnecessary FK to Visitor → revised before migrating.
6. `ERR_MODULE_NOT_FOUND` in tests from an extensionless `./db` import → split pure logic from DB access.
7. `check:http` notes-API failure in Docker → diagnosed as the expected missing Blob credential (out of scope), documented in the README.

## Testing results (final state)

| Check | Result |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm test` | 43/43 pass (39 pre-existing + 4 new) |
| `npm run build` | Clean; `/api/messages`, `/api/messages/[id]/replies` present |
| `npm run check:http` (against Docker) | 93 PASS; sole known gap: notes API 503 without Blob token (by design) |
| `npm run check:admin` (against Docker) | 11/11 PASS |
| 13-check database flow script | 13/13 PASS |
| Persistence probe across full `down` + `up` | Probe row survived; 4 visitors / 6 messages / 4 replies intact |
| Secrets scan (working tree, staged files, git history) | Clean |

**Final commit:** `6d29e20` on `test-new-function` at https://github.com/austin10231/portfolio-nextjs (this file added in the follow-up commit).
