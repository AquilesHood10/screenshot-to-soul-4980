# Running WorkForce HQ locally (without Lovable)

This guide runs the app on your machine against an **isolated local database**.
It never touches the production database, accounts or live site.

## Requirements

| Tool | Version |
|---|---|
| Node.js | 22 LTS or newer (verified on 24) |
| npm (or bun) | npm 10+ / bun 1.1+ |
| Docker Desktop | needed for the local Supabase stack |
| Supabase CLI | `npm i -g supabase` or `brew install supabase/tap/supabase` |

## 1. Get the code

```sh
git clone <your-private-repo-url> workforce-hq
cd workforce-hq
npm install          # or: bun install
```

## 2. Start an isolated local database and sign-in service

```sh
supabase init --force            # creates local-only config; do not commit changes to supabase/config.toml
supabase start                   # starts Postgres, Auth, a test mailbox (Inbucket) in Docker
supabase status                  # prints local URL, anon/publishable key, service role key
```

Apply the seven existing migrations, unchanged, in order:

```sh
for f in drizzle/migrations/0*.sql; do
  psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f "$f"
done
```

Migration 0000 seeds 24 **fictional** employees (HE-1001–HE-1024). Never load real records.

### Local administrator
Migrations 0002/0003 grant the admin role only to the configured administrator email once it is
verified. Locally, either sign up with that email and confirm it in the test mailbox
(http://127.0.0.1:54324), or grant a local test account directly:

```sql
INSERT INTO public.user_roles(user_id, role)
SELECT id, 'admin' FROM auth.users WHERE email = 'admin@example.test';
```

## 3. Configure environment

```sh
cp .env.example .env.local
# fill in the values printed by `supabase status`
```

The committed `.env` points at the hosted backend. `.env.local` overrides it and is git-ignored
(`*.local`). Always confirm `VITE_SUPABASE_URL` is `http://127.0.0.1:54321` before starting.

## 4. Commands

| Task | Command |
|---|---|
| Dev server | `npm run dev` (http://localhost:8080) |
| Tests | `npm test` |
| Lint | `npm run lint` |
| Production build | `npm run build` |
| Preview the build | `npm run preview` |

## Notes
- "Continue with Lovable" sign-in does not work locally; use email/password (and Google only if
  you configure it in the local stack).
- Stop the stack with `supabase stop`. Reset it with `supabase db reset` then re-run the migrations.
