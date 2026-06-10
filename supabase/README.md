# Supabase setup — Watcon Task Manager

Two ways to provision the database. **Use one, not both.**

## Option A — Raw SQL (this folder)
Best if you want to manage the schema directly in Supabase.

1. Create a Supabase project → open **SQL Editor**.
2. Run [`01_schema.sql`](./01_schema.sql) (enums, tables, indexes, triggers).
3. Run [`02_seed.sql`](./02_seed.sql) (demo team, tasks, meeting).

   **Upgrading a database that already existed** before the Projects module:
   do **not** re-run `01`/`02`. Run only
   [`03_add_projects.sql`](./03_add_projects.sql) — additive and idempotent. It
   adds the `Project` / `ProjectMember` / `Milestone` tables, the nullable
   `Task.projectId` / `Task.milestoneId` columns, and the `MANAGE_PROJECTS`
   permission. No existing data is altered.
4. Copy the **connection string** (Project → Settings → Database). Use the
   **Session/Transaction pooler** URI for serverless. Put it in `.env`:
   ```
   DATABASE_URL="postgresql://postgres.<ref>:<password>@<host>:6543/postgres?pgbouncer=true"
   ```
5. `npm install && npm run prisma:generate && npm run dev`.

> The SQL uses the exact table/column casing Prisma expects (`"User"`,
> `"passwordHash"`, …), so the app's Prisma client works without migrating.

## Option B — Prisma migrations (no SQL files)
1. Set `DATABASE_URL` to your Supabase connection string.
2. `npm run prisma:migrate` (creates the schema from `prisma/schema.prisma`).
3. `npm run db:seed` (same demo data as `02_seed.sql`, via `prisma/seed.ts`).

## Demo logins
| Login | Password | Role |
|-------|----------|------|
| report@watcon.net | `ChangeMe123!` | Owner |
| anjuman@watcon.net | `watcon123` | Admin |
| deepak@watcon.net | `watcon123` | Manager |
| harish@watcon.net / sanjeev@watcon.net | `watcon123` | Dept Head |
| gaytri / kulamani / manisha / mukesh.quotes / nitika / sunita @watcon.net | `watcon123` | Employee |
| mukesh.accounts@watcon.net | `watcon123` | Manager |

**Change all demo passwords before any real deployment.**

## Security note
Auth is handled by the app (NextAuth + `lib/rbac.ts`), and the DB is reached
only through Prisma. If you also expose tables via Supabase's auto REST/Realtime
APIs, enable Row Level Security and add policies — see the note at the bottom of
`01_schema.sql`.
