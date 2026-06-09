# Folder Architecture — Watcon Task Manager

Next.js 15 App Router, feature-first under `src/`. CSS Modules colocated with
components; design tokens global.

```
watcon-task-manager/
├─ docs/                         # SRS, ERD, this file, implementation plan
├─ prisma/
│  ├─ schema.prisma             # authoritative DB model
│  ├─ seed.ts                   # owner + designations + permissions seed
│  └─ migrations/               # generated SQL migrations
├─ public/
│  ├─ manifest.webmanifest      # PWA
│  └─ icons/                    # PWA + favicons
├─ server/
│  └─ socket.ts                 # standalone Socket.io server (real-time)
├─ src/
│  ├─ app/
│  │  ├─ (auth)/                # login, forgot, reset  (no shell)
│  │  ├─ (dashboard)/           # authenticated shell (sidebar+topbar)
│  │  │  ├─ layout.tsx
│  │  │  ├─ dashboard/          # role-aware dashboard
│  │  │  ├─ tasks/
│  │  │  ├─ meetings/
│  │  │  ├─ departments/
│  │  │  ├─ employees/
│  │  │  ├─ attendance/
│  │  │  ├─ leave/
│  │  │  ├─ overtime/
│  │  │  ├─ reports/
│  │  │  └─ settings/           # permissions matrix, work-time settings
│  │  ├─ api/
│  │  │  ├─ auth/[...nextauth]/route.ts
│  │  │  ├─ tasks/…             # route handlers (REST) per resource
│  │  │  └─ …
│  │  ├─ layout.tsx             # root: providers, fonts, PWA
│  │  └─ globals.css
│  ├─ components/
│  │  ├─ ui/                    # Button, Card, Modal, Table, Badge, Input, Toast…
│  │  ├─ layout/                # Sidebar, Topbar, BottomNav
│  │  ├─ tasks/ meetings/ …     # feature components
│  ├─ features/                 # domain logic per module (service + hooks + schema)
│  │  └─ tasks/{service.ts,queries.ts,schema.ts,store.ts}
│  ├─ lib/
│  │  ├─ prisma.ts              # singleton client
│  │  ├─ auth.ts                # NextAuth config + helpers
│  │  ├─ rbac.ts                # permission resolution + guards
│  │  ├─ socket-client.ts       # browser socket singleton
│  │  ├─ storage/               # file-storage abstraction (local adapter)
│  │  └─ export/                # pdf/excel/csv generators
│  ├─ providers/                # QueryClient, Session, Socket, Toast providers
│  ├─ stores/                   # zustand stores (ui, notifications)
│  ├─ styles/
│  │  ├─ tokens.css             # design tokens (navy theme)
│  │  └─ *.module.css
│  └─ types/                    # shared TS types
├─ .env.example
├─ next.config.ts
├─ tsconfig.json
└─ package.json
```

## Layering rules
- **RSC by default**; mark `'use client'` only for interactivity.
- Route handlers/server actions call **`features/*/service.ts`** (the only place that
  touches Prisma) → keeps DB access testable and centralized.
- **Zod schemas** in `features/*/schema.ts` are imported by both client forms (RHF
  resolver) and server validation — single source of truth.
- **TanStack Query** for all client data fetching/mutations with optimistic updates;
  **Zustand** only for ephemeral UI state (modals, notification feed, filters).
- **RBAC** enforced in `lib/rbac.ts` and called at the top of every mutating handler.
- Real-time: server emits to user rooms (`user:<id>`) and dept rooms (`dept:<id>`).
