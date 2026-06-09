# Watcon Task Manager

Enterprise task-management SaaS for Watcon International — tasks, meetings, employees,
departments, role-based permissions, real-time notifications, and reports.

## Stack
Next.js 15 (App Router, RSC) · TypeScript (strict) · PostgreSQL (Supabase) · Prisma ·
Auth.js v5 · TanStack Query · Zustand · React Hook Form + Zod · Socket.io · CSS Modules
(monochrome design tokens, no Tailwind) · lucide-react.

## Getting started
```bash
npm install

# 1. Configure the database (see supabase/README.md)
#    Put DATABASE_URL + DIRECT_URL in .env, and app secrets in .env.local

# 2. Schema + demo data
npm run prisma:push      # or: npm run prisma:migrate
npm run db:seed

# 3. Run
npm run socket           # terminal 1 — realtime notifications (optional in dev)
npm run dev              # terminal 2 — http://localhost:3000
```

### Demo logins
- Owner: `report@watcon.net` / `ChangeMe123!`
- Team: `<name>@watcon.net` / `watcon123` (e.g. `anjuman@`, `sunita@`)

**Change all demo passwords before deploying.**

## Docs
- `docs/01-SRS.md` — requirements
- `docs/02-ERD.md` — data model
- `docs/03-ARCHITECTURE.md` — folder architecture
- `docs/04-IMPLEMENTATION-PLAN.md` — build phases
- `docs/05-MODULE-WORKFLOWS.md` — how each module works
- `supabase/` — production SQL schema + seed

## Scripts
| Script | Purpose |
|--------|---------|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run socket` | Socket.io notifications server |
| `npm run prisma:push` | Sync schema to DB |
| `npm run db:seed` | Load demo data |
| `npm run typecheck` | `tsc --noEmit` |
