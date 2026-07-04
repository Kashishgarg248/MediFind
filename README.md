# MediFind — Blood Bank Management System

A production-oriented blood bank platform: donors, hospitals, and patients
find each other by blood group and location, with hospital inventory,
blood requests, and admin moderation.

## Architecture

- **Next.js 16 (App Router)** — frontend + API routes, one deployable unit.
- **Postgres via Prisma** — real persistent database (see `prisma/schema.prisma`).
- **HMAC-signed session tokens** (`lib/crypto.ts`, `lib/auth.ts`) — no external
  auth dependency, but properly signed and verified (not just base64).
- **Nodemailer** — real email alerts to matching donors when a request is
  created (`lib/mail.ts`). Falls back to console logging if SMTP isn't
  configured, so the app still runs without a mail account.

### "Decentralized" design decisions

Two things, by design, are *not* centrally controlled by admin:

1. **Inventory ownership.** Each hospital's blood stock lives in its own
   `BloodStock` rows (`prisma/schema.prisma`), written only by that
   hospital's own requests (`PUT /api/hospitals`) or atomically decremented
   when *that hospital* fulfills a request (`PATCH /api/requests`, see
   `lib/inventory.ts`). Admin's only powers over a hospital are approve /
   reject its registration — there is no "edit this hospital's stock"
   admin action.
2. **Tamper-evident audit log.** Every moderation action, stock change,
   and request fulfillment is written to a hash-chained `AuditLog`
   (`lib/audit.ts`): each row's hash commits to the previous row's hash
   plus its own content. Editing or deleting a row breaks the chain from
   that point forward, which `GET /api/admin/audit-log?verify=true`
   detects by recomputing every hash. This gives the same tamper-evidence
   property as a blockchain (append-only, cryptographically linked history)
   without needing a distributed network — appropriate for a single
   organization's system of record where the goal is *detecting* silent
   edits, not achieving multi-party consensus.

Concurrent fulfillment safety: stock decrements use a conditional
`UPDATE ... WHERE units >= X` inside a Prisma transaction
(`lib/inventory.ts`), so two hospitals (or two requests) racing to fulfill
from the same stock can't oversell it — the second one's condition simply
won't match and it fails cleanly with a 409, instead of corrupting the count.

## Local setup

```bash
npm install                     # also runs `prisma generate` (postinstall)
cp .env.example .env.local
# fill in DATABASE_URL (see below), optionally AUTH_SECRET and SMTP_*

npx prisma migrate dev --name init   # creates tables
npm run seed                         # demo accounts (see below)
npm run dev
```

### Getting a Postgres database

Any of these work — paste the connection string into `DATABASE_URL`:

- **Supabase** (free tier): Project Settings → Database → Connection string (URI, "Transaction" pooling mode for serverless).
- **Neon** (free tier, serverless Postgres): dashboard gives you a ready-to-use URI.
- **Vercel Postgres**: if deploying to Vercel, provision from the Storage tab and it wires the env var for you automatically.

### Demo accounts (after `npm run seed`)

| Role     | Email                   | Password  |
|----------|--------------------------|-----------|
| Admin    | admin@bloodbank.com     | admin123  |
| Donor    | alice@example.com       | password  |
| Hospital | hospital@example.com    | password  |
| Patient  | diana@example.com       | password  |

## Environment variables

See `.env.example` for the full list and comments. Summary:

- `DATABASE_URL` — **required**. Postgres connection string.
- `AUTH_SECRET` — required in production. Signs session tokens.
- `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `MAIL_FROM` — optional. Without these, the app logs emails instead of sending them; nothing breaks.

## Deploying (Vercel + Supabase/Neon example)

1. Push this repo to GitHub.
2. Create a Postgres database (Supabase/Neon) and copy its connection string.
3. Import the repo into Vercel. Add `DATABASE_URL`, `AUTH_SECRET`, and (optionally) the `SMTP_*` vars as Vercel environment variables.
4. Vercel's build runs `prisma generate && next build` automatically (see `package.json`'s `build` script). Before or after the first deploy, run migrations against the production database:
   ```bash
   DATABASE_URL="<your prod url>" npx prisma migrate deploy
   DATABASE_URL="<your prod url>" npm run seed   # optional, demo data
   ```
5. Done — your app is live with a real, persistent database.

## Notes on this sandbox's changes

This environment could not reach `binaries.prisma.sh` (Prisma's engine CDN)
or a live Postgres instance, so `prisma generate` / `prisma migrate` could
not be executed here to compile-verify the database layer end-to-end. All
Prisma schema and query code was written carefully against the standard
Prisma Client API, and everything *not* dependent on generated Prisma types
was type-checked successfully. Run the commands under **Local setup** above
in your own environment (which has normal network access) to generate the
client, create tables, and confirm everything compiles — that's the one
step I couldn't do for you here.

## Known limitations / good next steps for further hardening

- **Geo queries are in-app, not in-SQL.** Distance filtering happens in
  JavaScript after fetching candidate donors/hospitals. Fine at small-to-
  medium scale; for a large donor base, add PostGIS (`earthdistance` /
  `cube` extensions on Postgres) and push the radius filter into the query.
- **Email is best-effort.** `sendMailBulk` doesn't retry failed sends. For
  production-grade delivery guarantees, queue outbound mail (e.g. a simple
  `EmailJob` table processed by a cron/worker) instead of sending inline.
- **No SMS yet.** You asked to skip SMS for now — `lib/mail.ts` is where
  you'd add a Twilio (or similar) call following the same "never throws,
  never blocks the response" pattern used for email.
- **Rate limiting** currently only covers login attempts. Consider adding
  it to `POST /api/requests` and `POST /api/auth/register` too, to blunt
  spam/abuse at real-world scale.
