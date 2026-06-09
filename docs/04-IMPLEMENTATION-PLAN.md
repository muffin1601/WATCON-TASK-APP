# Implementation Plan — Watcon Task Manager

> **Scope change (2026-06-09):** Narrowed to a focused **Task Manager**. The HR
> modules — Attendance, Leave, Overtime, Payroll — were **removed** from scope.
> Active modules: Auth, Dashboard, Tasks, Meetings, Departments, Employees/Users,
> Permissions (RBAC), Notifications, Reports. Permission keys reduced to
> CREATE/EDIT/DELETE_TASKS, CREATE/DELETE_EMPLOYEES, CREATE_DEPARTMENTS,
> MANAGE_MEETINGS, VIEW_REPORTS. Production DB target: **Supabase** (see
> `supabase/`). Phases 7 (Attendance) and 8 (Leave/Overtime) are dropped;
> remaining: 9 → Notifications, 10 → Reports/Exports, 11 → Hardening.


Built in ordered, non-breaking increments. Each phase ends compilable.

## Phase 0 — Foundation  ✅ (this turn)
- Planning docs (SRS, ERD, architecture, this plan).
- `package.json`, `tsconfig.json`, `next.config.ts`, `.env.example`, `.gitignore`.
- Complete `prisma/schema.prisma` + seed.
- Design tokens (`styles/tokens.css`) + `globals.css` from prototype design system.

## Phase 1 — Core platform
- `lib/prisma.ts`, `lib/auth.ts` (NextAuth Credentials), `lib/rbac.ts`.
- Providers (Session, QueryClient, Toast, Socket). Root layout + fonts + PWA manifest.
- Auth routes: login / forgot / reset / change-password; middleware guard.

## Phase 2 — Dashboard shell
- `(dashboard)/layout.tsx`: Sidebar + Topbar + BottomNav + NotificationBell.
- UI kit: Button, Card, Modal, Input, Select, Badge, Table, Toast, EmptyState.
- Role-aware dashboard with stat cards + today strip.

## Phase 3 — Tasks (flagship)
- Service + Zod + queries + store. List/filters, create/edit, claim, complete/reopen,
  comments, attachments, activity timeline. Socket task events.

## Phase 4 — Departments & Employees
- Department CRUD; Employee CRUD, multi-department assignment, disable, permissions.

## Phase 5 — Permissions matrix
- Settings → configurable permission grid per user; `rbac.ts` resolution.

## Phase 6 — Meetings
- CRUD, invite people/departments, reminders, calendar + today/upcoming.

## Phase 7 — Attendance
- Check-in/out (geo + selfie capture), work-time settings, derived status, logs.

## Phase 8 — Leave & Overtime
- Leave apply/approve/reject + balances; overtime rate + auto cost calc.

## Phase 9 — Notifications (real-time)
- Socket server, user/dept rooms, notification center, unread badge.

## Phase 10 — Reporting & exports
- Task/attendance/leave/meeting reports; PDF/Excel/CSV export.

## Phase 11 — Hardening
- PWA offline shell, a11y pass, error boundaries, rate-limit, e2e smoke, seed polish.

## Conventions
- Strict TS, no `any`. Zod-validate every input. RBAC at top of every mutation.
- ActivityLog write on every create/update/delete. CSS Modules only.
