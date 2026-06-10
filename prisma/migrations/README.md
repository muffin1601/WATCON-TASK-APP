# Database migrations

This project now uses **versioned Prisma migrations** instead of `prisma db push`.
The history is the source of truth for the schema and must be applied in order.

## One-time baseline (existing databases that were built with `db push`)

Your current production/staging DB already contains every table in `00000000000000_init`.
Tell Prisma it is already applied **without re-running it**, then apply the new one:

```bash
# 1. Mark the baseline as already-applied (does NOT touch your data)
npx prisma migrate resolve --applied 00000000000000_init

# 2. Apply the additive Projects migration
npx prisma migrate deploy

# 3. Refresh demo data (idempotent — safe to re-run)
npm run db:seed
```

## Fresh databases

```bash
npx prisma migrate deploy   # applies init + add_projects from empty
npm run db:seed
```

## Going forward

- Change `schema.prisma`, then: `npx prisma migrate dev --name <change>`
- Never use `prisma db push` against a migrated database — it desyncs history.

## What `20260610000000_add_projects` adds

Purely additive (no data loss): `Project`, `ProjectMember`, `Milestone` tables,
`ProjectStatus` / `MilestoneStatus` enums, and nullable `Task.projectId` /
`Task.milestoneId` columns. Existing tasks are unaffected.
