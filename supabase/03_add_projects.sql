-- ============================================================================
-- Watcon Task Manager — Migration 03: Projects, Project Members, Milestones
-- Run this in the Supabase SQL editor on an EXISTING database that was built
-- with 01_schema.sql. Purely additive and fully idempotent: safe to re-run,
-- no existing data is touched (new Task columns are nullable).
--
-- Fresh databases do NOT need this file — 01_schema.sql already includes it.
-- ============================================================================

-- ----------------------------- Enums ---------------------------------------
do $$ begin
  create type "ProjectStatus" as enum ('PLANNING','ACTIVE','ON_HOLD','COMPLETED','CANCELLED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type "MilestoneStatus" as enum ('UPCOMING','IN_PROGRESS','COMPLETED');
exception when duplicate_object then null; end $$;

-- ----------------------------- Tables --------------------------------------
create table if not exists "Project" (
  "id"           text primary key default gen_random_uuid()::text,
  "code"         text not null unique,
  "name"         text not null,
  "description"  text,
  "status"       "ProjectStatus" not null default 'PLANNING',
  "priority"     "Priority"      not null default 'MEDIUM',
  "startDate"    timestamptz,
  "dueDate"      timestamptz,
  "budget"       numeric(14,2),
  "color"        text,
  "departmentId" text references "Department"("id") on delete set null,
  "leadId"       text references "Employee"("id")   on delete set null,
  "createdAt"    timestamptz not null default now(),
  "updatedAt"    timestamptz not null default now()
);
create index if not exists "Project_status_idx"       on "Project"("status");
create index if not exists "Project_departmentId_idx" on "Project"("departmentId");
create index if not exists "Project_leadId_idx"       on "Project"("leadId");

create table if not exists "ProjectMember" (
  "projectId"  text not null references "Project"("id")  on delete cascade,
  "employeeId" text not null references "Employee"("id") on delete cascade,
  "role"       text not null default 'MEMBER',
  primary key ("projectId","employeeId")
);
create index if not exists "ProjectMember_employeeId_idx" on "ProjectMember"("employeeId");

create table if not exists "Milestone" (
  "id"          text primary key default gen_random_uuid()::text,
  "projectId"   text not null references "Project"("id") on delete cascade,
  "name"        text not null,
  "description" text,
  "dueDate"     timestamptz,
  "status"      "MilestoneStatus" not null default 'UPCOMING',
  "order"       integer not null default 0,
  "createdAt"   timestamptz not null default now()
);
create index if not exists "Milestone_projectId_idx" on "Milestone"("projectId");

-- --------------------- Task: nullable links to projects --------------------
alter table "Task" add column if not exists "projectId"   text;
alter table "Task" add column if not exists "milestoneId" text;

do $$ begin
  alter table "Task" add constraint "Task_projectId_fkey"
    foreign key ("projectId") references "Project"("id") on delete set null;
exception when duplicate_object then null; end $$;

do $$ begin
  alter table "Task" add constraint "Task_milestoneId_fkey"
    foreign key ("milestoneId") references "Milestone"("id") on delete set null;
exception when duplicate_object then null; end $$;

create index if not exists "Task_projectId_idx"   on "Task"("projectId");
create index if not exists "Task_milestoneId_idx" on "Task"("milestoneId");

-- ------------------- Permission: MANAGE_PROJECTS ---------------------------
insert into "Permission"("key","label","category") values
  ('MANAGE_PROJECTS','Manage Projects','Projects')
on conflict ("key") do nothing;

-- Grant it to every OWNER (mirrors the owner-gets-all rule in 02_seed.sql).
insert into "UserPermission"("userId","permissionId","allow")
select u."id", pm."id", true
from "User" u
cross join "Permission" pm
where u."role" = 'OWNER' and pm."key" = 'MANAGE_PROJECTS'
on conflict ("userId","permissionId") do nothing;
