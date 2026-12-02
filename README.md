# Mutian He — Next.js Portfolio

Independent recreation of [Mutian He's existing portfolio](https://mutianhe.com/index.html) for **SCU ISBA 2438 Assignment 2: Portfolio Website**. It preserves the original layout, biography, bilingual content, blue palette, Poppins typography, photos, documents, theme switcher and motion design.

The original `austin10231/my-profile` repository, `mutianhe.com`, DNS and deployment are unchanged. This repository and its Vercel deployment are separate.

**Live website:** https://portfolio-nextjs-mu-black.vercel.app

**New repository:** https://github.com/austin10231/portfolio-nextjs

## Stack and features

- Next.js 16.4.5 App Router, React 19.3.1, TypeScript and CSS.
- Required pages at `/`, `/about-me`, `/projects` and `/contact-me-server-form`, plus the retained Experience page, `/contact` compatibility page and Smart Parking gallery.
- Eight data-driven `/projects/[slug]` detail pages, generated using `generateStaticParams`; unknown slugs return 404.
- Real Contact form with Zod server validation, PostgreSQL storage through Prisma (Assignment 3), and optional email notification through Formspree.
- PostgreSQL database with three related models (Visitor, Message, Reply), Prisma migrations, seed data and a persistent Docker volume (Assignment 3).
- Admin dashboard at `/admin`: view every message with its visitor and replies, and reply to any message (Assignment 3).
- Project Manager at `/project-manager`: add, view, edit and delete your own projects (title, description, technology stack, status) with LocalStorage persistence and form validation.
- Task Tracker at `/task-tracker`: a second LocalStorage CRUD feature (add, check off, edit, delete simple tasks) stored under the `portfolio-tasks` key.
- Notes at `/notes` with `/api/notes`: full server-side JSON CRUD (GET, POST, PUT, PATCH, DELETE) with Zod validation, 201/200/400/404/405 responses, private Vercel Blob persistence and a server log line for every operation. The page itself is a parent component that fetches on the server and passes the notes to child components through props.
- English/Chinese and light/dark preferences persisted in browser storage; language-aware resume downloads.
- Original reveal, page-entry, card-tilt, magnetic-button and stardust effects with listener cleanup and reduced-motion/touch handling.
- All original images and PDFs copied into the new project and verified against their source Git hashes. No original-domain asset dependency.
- Old `.html` paths redirect locally to the new routes.

## Install and run

Requires **Node.js 24**, npm and **Docker Desktop** (or any Docker engine with Compose).

### Quick start with Docker Compose (recommended for Assignment 3)

```sh
npm ci
docker compose up --build
```

This starts both services together:

- `db`: PostgreSQL 17 with a **persistent named volume** (`portfolio-db-data`), published on host port **5433**.
- `web`: the Next.js portfolio on http://localhost:3000. On every start it applies Prisma migrations (`prisma migrate deploy`), adds seed data (`prisma db seed`) and starts the server. The web container waits for the database health check, so the app and database come up together.

Open http://localhost:3000. Stop with `Ctrl+C` / `docker compose down`; the database volume keeps all data either way. Delete the data only with `docker compose down -v`.

### Local development without Docker for the web app

Keep only the database in Docker and run Next.js on the host:

```sh
npm ci
cp .env.example .env          # then edit values if needed
docker compose up -d db
npx prisma migrate dev        # apply migrations while developing
npm run dev
```

### Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `.env` locally, `docker-compose.yml` in Docker | PostgreSQL connection string used by Prisma. Local dev uses `localhost:5433`; inside Compose the host is `db:5432`. |
| `ADMIN_PASSWORD` | `.env` locally, `docker-compose.yml` in Docker | Password for `/admin`. Server-only; never commit real values. |
| `ADMIN_SESSION_SECRET` | `.env` locally | Optional separate secret for signing admin session cookies; falls back to `ADMIN_PASSWORD`. |
| `CONTACT_FORM_ENDPOINT` | `.env` locally | Optional Formspree endpoint that receives an email copy of valid contact messages. |
| `BLOB_READ_WRITE_TOKEN` | `.env.local` (Vercel pull) | Only used by the `/notes` feature, which stays on Vercel Blob. Without it `/api/notes` returns 503 and the page shows a storage notice. |

## Assignment 3: PostgreSQL + Prisma

The Contact Me pages (`/contact-me`, `/contact`, `/contact-me-server-form`) and the Admin dashboard now use a real PostgreSQL database through Prisma instead of Vercel Blob.

**Data model** (see `prisma/schema.prisma`):

- `Visitor` — one row per person, matched by unique `email`; has many `Message`s.
- `Message` — a contact submission with a `visitorId` foreign key to `Visitor` (cascade delete) and many `Reply`s.
- `Reply` — an admin answer with a `messageId` foreign key to `Message` (cascade delete).

So: `Visitor 1—∞ Message 1—∞ Reply`. Submitting the same email twice reuses the existing visitor and adds another message. The Admin page reads messages **with their related visitor and replies** in one query, and each row has a reply form.

**API endpoints:**

| Method and path | Auth | Success | Errors |
| --- | --- | --- | --- |
| `POST /api/contact` | public | 200 message saved | 400 validation/JSON, 403 origin, 405, 413, 415, 503 DB unavailable |
| `GET /api/messages` | admin session | 200 messages with visitor + replies | 401 unauthorized, 503 |
| `POST /api/messages/[id]/replies` | admin session | 201 reply saved | 400 invalid, 404 unknown message, 401, 405 |

All inputs are validated with Zod **before** anything is saved; invalid submissions are rejected with field errors and never reach the database.

### Migration commands

```sh
npx prisma migrate dev          # develop: apply migrations and regenerate the client
npx prisma migrate deploy       # production/containers: apply existing migrations only
npx prisma studio               # browse data in a local UI at localhost:5555
```

Migrations live in `prisma/migrations` and run automatically when the `web` container starts.

### Seed commands

```sh
npx prisma db seed              # idempotent: 2 visitors, 3 messages, 2 replies
```

The seed (see `prisma/seed.mjs`) is safe to run repeatedly and covers all three models. The `web` container runs it on every start.

### Testing instructions

```sh
npm run typecheck               # TypeScript, no emit
npm test                        # 43 unit tests (contact, messages, notes, admin auth, ...)
npm run build                   # production build
npm run check:http              # 90+ HTTP checks against http://localhost:3000
npm run check:admin -- http://localhost:3000 admin-password   # full /admin login flow
```

With `docker compose up --build` running, manually verify the Assignment 3 features:

1. Open http://localhost:3000/contact-me and submit a valid message → "saved" confirmation.
2. Submit an invalid message (1-character name) → inline field errors, nothing stored (check `npx prisma studio`).
3. Open http://localhost:3000/admin, sign in with `ADMIN_PASSWORD` (locally `admin-password`) → messages listed newest first with visitor names, emails and replies.
4. Write a reply under any message → it appears immediately (form posts to `/api/messages/[id]/replies`).
5. Run `docker compose down && docker compose up -d` → all messages and replies are still there (persistent volume).


## Contact configuration and behavior

Since Assignment 3, each valid submission is stored in the **PostgreSQL database through Prisma** (Visitor upserted by email + Message row); see [Assignment 3](#assignment-3-postgresql--prisma). The Vercel Blob store from Assignment 2 is no longer used by the contact flow; the `/notes` feature still uses it.

Set `CONTACT_FORM_ENDPOINT=https://formspree.io/f/YOUR_FORM_ID` for email notifications. The owner authorized reuse of the existing Formspree destination; its settings and the original website are unchanged.

The server trims and validates name (2-80 characters), email (valid format, at most 254 characters), and message (10-5,000 characters). Invalid requests receive HTTP 400 with field errors and are never saved. Malformed JSON, oversized bodies, honeypot submissions and cross-origin browser requests are also rejected.

A failed database save returns HTTP 503 and never reports success or attempts email. After persistence, email is attempted. If notification succeeds, the form shows "sent"; if it fails or is unconfigured, the form accurately shows "saved". A notification failure does not lose the stored message. Public responses include only an acknowledgement and opaque ID, never private fields. There is no public listing API for messages: `GET /api/messages` and the reply endpoint require a valid admin session cookie.

## Project Manager (Midterm update)

`/project-manager` is a browser-side CRUD page linked from the navigation. Each project has a **title** (2–80 characters), **description** (10–2,000 characters), **technology stack** (one or more comma-separated items) and **status** (Planned, In Progress or Completed). You can add, view, edit and delete projects; deleting asks for confirmation, and editing reuses the same form. The Zod schema validates every field and shows clear messages next to the offending input.

**How LocalStorage works here:** LocalStorage is a small key–value store that the browser keeps on disk per site, so data survives page refreshes and browser restarts (but stays on that device and browser only; it is never sent to any server). The page reads the saved list from the key `portfolio-projects` when it loads, and writes the whole updated list back as JSON after every add, edit or delete. If the key is empty (first visit), the page shows a small starter list; if the stored JSON is unreadable, it falls back to the starter list and shows a notice instead of crashing. Reads and writes are wrapped in try/catch, so private-browsing modes that block storage only show an "unavailable" warning. On first load the list comes from LocalStorage after mount, which avoids server-rendering mismatches.

## Task Tracker (LocalStorage, midterm update)

`/task-tracker` is a second, deliberately simple LocalStorage feature (kept separate from Projects, Blogs and the theme/language toggles). Each task has a **title** (1–120 characters) and a **done** checkbox. You can add a task, check or uncheck it, edit its title through the same form, and delete it with confirmation. It persists under the LocalStorage key `portfolio-tasks` using the same read/fallback/write approach described above: starter tasks on first visit, graceful recovery from unreadable data, and an "unavailable" warning when storage is blocked. Changes remain after refreshing the page.

## Notes API (server-side JSON, midterm update)

`/notes` is backed by a real backend JSON API stored as one private JSON document in Vercel Blob (separate from contact submissions). A note is **text** (1–500 characters) plus server-managed `id`, `createdAt` and `updatedAt`. Every operation is validated with Zod and returns proper status codes; every operation writes a server log line like `[notes-api] POST /api/notes -> 201 (634ms)` that is visible in the `next start` terminal locally and in Vercel → Logs in production, which makes the API easy to demonstrate on video.

| Method and path | Success | Error responses |
| --- | --- | --- |
| `GET /api/notes` | 200 list | 503 storage unavailable |
| `POST /api/notes` | **201 Created** + `Location` header | 400 invalid JSON/validation, 405, 413, 503 |
| `GET /api/notes/[id]` | 200 note | 404 not found, 503 |
| `PUT /api/notes/[id]` | 200 updated | 400, 404, 405, 413, 503 |
| `PATCH /api/notes/[id]` | 200 updated | 400, 404, 405, 413, 503 |
| `DELETE /api/notes/[id]` | 200 deleted | 404, 405, 503 |

**React props example:** `/notes/page.tsx` is a server component (the parent). It fetches the notes on the server and passes them to the `NotesBoard` client component through props; `NotesBoard` passes each note and its edit/delete callbacks down to the `NoteItem` child through props. Submitting the form calls the API and refreshes the server-rendered list.

## Routes

| Route | Content |
| --- | --- |
| `/` | Introduction, education, experience/project gateways, 24 skills, resumes and social links |
| `/about-me` | Original biography, education and skills shared with Home |
| `/experience` | AWS/RiskLens and SCU research; `#industry` and `#research` select panels |
| `/projects` | All eight original project cards and gallery link |
| `/projects/[slug]` | Unique detail page with original description, stack and external links |
| `/contact-me-server-form` | Required server-validated form saving to PostgreSQL through Prisma |
| `/contact-me` | Contact page submitting through the `/api/contact` API |
| `/project-manager` | LocalStorage CRUD: add, view, edit and delete your own projects |
| `/task-tracker` | LocalStorage CRUD: add, check off, edit and delete simple tasks |
| `/notes` | Server-side JSON notes; parent component fetches and passes data to children via props |
| `/admin` | Password-protected dashboard listing all contact submissions |
| `/contact` | Existing contact page retained for compatibility |
| `/ui-design` | Six original Smart Parking interface images |
| `/api/contact` | POST-only validation, PostgreSQL persistence (Prisma) and optional email notification |
| `/api/messages` | Admin-only GET list of messages with visitor and replies (Prisma) |
| `/api/messages/[id]/replies` | Admin-only POST to add a reply to one message (201) |
| `/api/notes` | GET list, POST create (201) for the server-side JSON notes |
| `/api/notes/[id]` | GET one, PUT/PATCH update, DELETE for the server-side JSON notes |

## Structure

```text
docker-compose.yml  db (PostgreSQL + persistent volume) and web (Next.js) services
Dockerfile          web image: install, prisma generate, build, migrate, seed, start
prisma/             schema.prisma, migrations/ and seed.mjs
src/app/            App Router pages, metadata, redirects and Route Handlers
src/components/     Shared shell, localization, project cards, tabs, forms and effects
src/data/           Original bilingual text, project data and skills
src/lib/            Server validation, Prisma access, delivery, project lookup and the Project Manager/Task Tracker/Notes schemas and storage
public/             Original images/PDFs and local Font Awesome files
tests/              Server boundary and original-content integrity tests
scripts/            HTTP integration checks against local or deployed URLs
docs/               AI log, decisions, verification, demo and submission materials
```

## Verification

```sh
npm run typecheck
npm test
npm run build
# Start the server in another terminal, then:
npm run check:http
# Or verify a deployment (does not send valid messages):
npm run check:http -- https://YOUR_DEPLOYMENT.vercel.app
```

The test suite covers input boundaries, validation before delivery, real success/failure response semantics, data integrity and asset hashes. HTTP checks cover all routes, all eight detail pages, 404s, legacy redirects, all copied assets and server validation. Browser QA covers desktop/tablet/mobile viewports, preferences, navigation, experience tabs and Contact feedback.

### Verify real JSON persistence and privacy

With this project's Blob credential loaded in `.env.local`:

```sh
npm run check:storage -- https://portfolio-nextjs-mu-black.vercel.app
# Re-read the reported ID after a redeploy without sending another message:
npm run check:storage -- https://portfolio-nextjs-mu-black.vercel.app SUBMISSION_ID
```

The first command sends one clearly labeled synthetic QA message. It reads back the actual JSON with owner credentials and verifies that anonymous Blob access and public submission paths are blocked. The script prints a verification summary, not message contents or credentials. Unit tests use isolated test doubles; this separate integration check verifies the real Vercel service.

## Deploy to Vercel

Deploy this repository to the existing **portfolio-nextjs** Vercel project. Keep Node.js 24, set `DATABASE_URL` (for example a hosted PostgreSQL such as Vercel Postgres/Neon) and `ADMIN_PASSWORD` for Production/Preview, and keep the private Blob store connected for `/notes`. Run `npx prisma migrate deploy` against the production database once. Do not configure a static export: `/api/contact` requires the server runtime. Keep the independent Vercel address; do not attach the original custom domain.

## Assignment evidence

- [English prompt history (initial development)](docs/AI_Prompt_History_English.md)
- [Three real AI issues and fixes](docs/AI_Issues_and_Fixes_English.md)
- [Full development log](docs/ai-development-log.md)
- [Technical and design decisions](docs/decisions.md)
- [Verification report](docs/verification.md)
- [Video demonstration checklist](docs/demo-checklist.md)
- [Midterm rubric compliance checklist](docs/midterm-rubric-checklist.md)
- [Part 1 submission checklist](docs/Assignment2_Part1_Submission_Checklist.md)
- [Screenshots](docs/screenshots)

**AI assistance:** Viber was used for analysis, implementation, testing and documentation.

## Source and licenses

Reference: [austin10231/my-profile](https://github.com/austin10231/my-profile), pinned at `3ef6c8264a0efb6a8e42f752a34b3e2e4caf56db`. All biography and project claims come from that portfolio; no personal history or project results were invented. The original template's Raj Shekhar MIT attribution is retained in [LICENSE](LICENSE). Font Awesome 6.5.1 retains its [upstream license](public/vendor/fontawesome/LICENSE.txt). Poppins is self-hosted by Next.js's font integration.
