# FairPick

A simple, mobile-friendly web app for fair random picking in any group. The admin adds members and starts a session. Each person draws a unique random number through a private invite link. Picks are atomic — two people tapping together can never land on the same number.

## Features

- **Admin account** — email + password, one group or many.
- **Invite links** — each member gets a unique, unguessable URL. No passwords.
- **Random draw only** — members don't choose a number; they draw one.
- **Admin session control** — start, pause (while no-one has drawn), and end.
- **Auto-sized slots** — total slots always match member count.
- **Hidden until revealed** — members see their own draw immediately; other names stay hidden until the admin ends the session.
- **Atomic fairness** — DB-level unique constraint prevents double-picks.
- **Mobile-first, Geist-typeset UI.**

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + Geist font
- Prisma + **Postgres 16**
- iron-session (cookie-based admin session)
- bcryptjs, nanoid, zod

## Running locally

You need Docker Desktop (for the Postgres container) and Node 18+.

```bash
# 1. install
npm install

# 2. start Postgres (and keep it running in the background)
docker compose up -d

# 3. environment — copy the template if you don't have .env yet
cp .env.example .env
# then edit .env: set IRON_SESSION_PASSWORD to 32+ random characters
# (openssl rand -base64 48 is a good one-liner)

# 4. database schema
npx prisma migrate dev

# 5. dev server
npm run dev
# → http://localhost:3000
```

When you're done for the day, `docker compose stop` pauses Postgres; `docker compose up -d` brings it back with data intact (it's on a named Docker volume, `fairpick_pgdata`).

To wipe the dev database entirely: `docker compose down -v` removes the volume, then `docker compose up -d && npx prisma migrate dev`.

### First run

1. Open `http://localhost:3000/admin/signup` and create an admin account.
2. Create a group.
3. Add each member by name — copy their invite link or press the WhatsApp button.
4. When everyone is ready, press **Start session**.
5. Members open their links and draw a random number.
6. When everyone has drawn, press **End session & reveal names**.

### Turning off signup

Once the admin is registered, set `ALLOW_SIGNUP="false"` in `.env` to block new admin signups.

## Deploying to production

Any Node host works (Vercel, Render, Fly, a VPS) with any managed Postgres (Neon, Supabase, Railway, RDS, etc.).

1. In your host's env vars, set:
   - `DATABASE_URL` — your managed Postgres URL (usually includes `?sslmode=require`).
   - `IRON_SESSION_PASSWORD` — 32+ random chars.
   - `NEXT_PUBLIC_APP_URL` — the public URL of your deployment.
   - `ALLOW_SIGNUP` — `true` once, then flip to `false` after the admin signs up.
2. Before your first request, run: `npx prisma migrate deploy`.

No application code changes are needed.

## Why the picks are trustworthy

`prisma/schema.prisma`:

```prisma
model Member {
  ...
  pickedNumber Int?
  @@unique([groupId, pickedNumber])
}
```

The pick handler (`app/api/pick/[token]/route.ts` and `…/random/route.ts`) issues:

```ts
await prisma.member.update({
  where: { id: member.id, pickedNumber: null }, // can't pick twice
  data:  { pickedNumber: n, pickedAt: new Date() },
});
```

Two concurrent writes with the same `(groupId, pickedNumber)` can't both succeed — Postgres raises a uniqueness error and the second request gets a clear "that number was just taken" message. No application-level locks required; the database is the source of truth.
