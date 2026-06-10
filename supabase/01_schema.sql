-- ============================================================================
-- Watcon Task Manager — Production schema for Supabase (PostgreSQL)
-- Identifier casing matches the Prisma schema EXACTLY ("User", "passwordHash", …)
-- so the app's Prisma client works against this database without migration.
-- Run this in the Supabase SQL editor (or `supabase db` / psql) first,
-- then run 02_seed.sql for demo data.
-- ============================================================================

create extension if not exists pgcrypto;  -- gen_random_uuid() + crypt()/bcrypt

-- ----------------------------- Enums ---------------------------------------
do $$ begin
  create type "Role" as enum ('OWNER','ADMIN','DEPARTMENT_HEAD','MANAGER','EMPLOYEE');
exception when duplicate_object then null; end $$;

do $$ begin
  create type "EmployeeStatus" as enum ('ACTIVE','DISABLED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type "TaskType" as enum ('EMPLOYEE_TASK','DEPARTMENT_TASK');
exception when duplicate_object then null; end $$;

do $$ begin
  create type "TaskStatus" as enum ('PENDING','IN_PROGRESS','REVIEW','COMPLETED','OVERDUE','CANCELLED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type "Priority" as enum ('LOW','MEDIUM','HIGH','CRITICAL');
exception when duplicate_object then null; end $$;

do $$ begin
  create type "NotificationType" as enum
    ('TASK_ASSIGNED','TASK_UPDATED','TASK_COMPLETED','TASK_COMMENT','MEETING_INVITE','MEETING_REMINDER');
exception when duplicate_object then null; end $$;

-- ----------------------------- Identity ------------------------------------
create table if not exists "User" (
  "id"           text primary key default gen_random_uuid()::text,
  "email"        text not null unique,
  "passwordHash" text not null,
  "role"         "Role" not null default 'EMPLOYEE',
  "createdAt"    timestamptz not null default now(),
  "updatedAt"    timestamptz not null default now()
);

create table if not exists "PasswordResetToken" (
  "id"        text primary key default gen_random_uuid()::text,
  "userId"    text not null references "User"("id") on delete cascade,
  "token"     text not null unique,
  "expiresAt" timestamptz not null,
  "usedAt"    timestamptz,
  "createdAt" timestamptz not null default now()
);
create index if not exists "PasswordResetToken_userId_idx" on "PasswordResetToken"("userId");

create table if not exists "Permission" (
  "id"       text primary key default gen_random_uuid()::text,
  "key"      text not null unique,
  "label"    text not null,
  "category" text not null default 'General'
);

create table if not exists "UserPermission" (
  "id"           text primary key default gen_random_uuid()::text,
  "userId"       text not null references "User"("id") on delete cascade,
  "permissionId" text not null references "Permission"("id") on delete cascade,
  "allow"        boolean not null default true,
  unique ("userId","permissionId")
);
create index if not exists "UserPermission_userId_idx" on "UserPermission"("userId");

-- ----------------------------- Org -----------------------------------------
create table if not exists "Designation" (
  "id"       text primary key default gen_random_uuid()::text,
  "title"    text not null unique,
  "isCustom" boolean not null default false
);

create table if not exists "Department" (
  "id"          text primary key default gen_random_uuid()::text,
  "name"        text not null unique,
  "description" text,
  "createdAt"   timestamptz not null default now()
);

create table if not exists "Employee" (
  "id"            text primary key default gen_random_uuid()::text,
  "employeeCode"  text not null unique,
  "userId"        text not null unique references "User"("id") on delete cascade,
  "name"          text not null,
  "phone"         text,
  "designationId" text references "Designation"("id") on delete set null,
  "joiningDate"   timestamptz,
  "status"        "EmployeeStatus" not null default 'ACTIVE',
  "profilePhoto"  text,
  "createdAt"     timestamptz not null default now(),
  "updatedAt"     timestamptz not null default now()
);

create table if not exists "EmployeeDepartment" (
  "employeeId"   text not null references "Employee"("id") on delete cascade,
  "departmentId" text not null references "Department"("id") on delete cascade,
  "isHead"       boolean not null default false,
  primary key ("employeeId","departmentId")
);
create index if not exists "EmployeeDepartment_departmentId_idx" on "EmployeeDepartment"("departmentId");

-- ----------------------------- Tasks ---------------------------------------
create table if not exists "Task" (
  "id"             text primary key default gen_random_uuid()::text,
  "title"          text not null,
  "description"    text,
  "type"           "TaskType" not null default 'EMPLOYEE_TASK',
  "priority"       "Priority" not null default 'MEDIUM',
  "status"         "TaskStatus" not null default 'PENDING',
  "startDate"      timestamptz,
  "dueDate"        timestamptz,
  "completionDate" timestamptz,
  "assignedById"   text not null references "Employee"("id"),
  "departmentId"   text references "Department"("id") on delete set null,
  "createdAt"      timestamptz not null default now(),
  "updatedAt"      timestamptz not null default now()
);
create index if not exists "Task_status_idx"       on "Task"("status");
create index if not exists "Task_departmentId_idx"  on "Task"("departmentId");
create index if not exists "Task_assignedById_idx"  on "Task"("assignedById");

create table if not exists "TaskAssignee" (
  "taskId"     text not null references "Task"("id") on delete cascade,
  "employeeId" text not null references "Employee"("id") on delete cascade,
  primary key ("taskId","employeeId")
);
create index if not exists "TaskAssignee_employeeId_idx" on "TaskAssignee"("employeeId");

create table if not exists "TaskComment" (
  "id"        text primary key default gen_random_uuid()::text,
  "taskId"    text not null references "Task"("id") on delete cascade,
  "authorId"  text not null references "Employee"("id") on delete cascade,
  "body"      text not null,
  "createdAt" timestamptz not null default now()
);
create index if not exists "TaskComment_taskId_idx" on "TaskComment"("taskId");

create table if not exists "TaskAttachment" (
  "id"        text primary key default gen_random_uuid()::text,
  "taskId"    text not null references "Task"("id") on delete cascade,
  "fileName"  text not null,
  "url"       text not null,
  "mimeType"  text,
  "sizeBytes" integer,
  "createdAt" timestamptz not null default now()
);
create index if not exists "TaskAttachment_taskId_idx" on "TaskAttachment"("taskId");

-- ----------------------------- Meetings ------------------------------------
create table if not exists "Meeting" (
  "id"          text primary key default gen_random_uuid()::text,
  "title"       text not null,
  "description" text,
  "date"        timestamptz not null,
  "time"        text not null,
  "location"    text,
  "createdById" text not null references "Employee"("id"),
  "createdAt"   timestamptz not null default now()
);
create index if not exists "Meeting_date_idx" on "Meeting"("date");

create table if not exists "MeetingParticipant" (
  "meetingId"    text not null references "Meeting"("id") on delete cascade,
  "employeeId"   text not null references "Employee"("id") on delete cascade,
  "reminderMins" integer not null default 60,
  primary key ("meetingId","employeeId")
);
create index if not exists "MeetingParticipant_employeeId_idx" on "MeetingParticipant"("employeeId");

create table if not exists "MeetingDepartment" (
  "meetingId"    text not null references "Meeting"("id") on delete cascade,
  "departmentId" text not null references "Department"("id") on delete cascade,
  primary key ("meetingId","departmentId")
);

create table if not exists "MeetingFile" (
  "id"        text primary key default gen_random_uuid()::text,
  "meetingId" text not null references "Meeting"("id") on delete cascade,
  "fileName"  text not null,
  "url"       text not null,
  "createdAt" timestamptz not null default now()
);
create index if not exists "MeetingFile_meetingId_idx" on "MeetingFile"("meetingId");

-- ----------------------------- Notifications -------------------------------
create table if not exists "Notification" (
  "id"         text primary key default gen_random_uuid()::text,
  "employeeId" text not null references "Employee"("id") on delete cascade,
  "type"       "NotificationType" not null,
  "title"      text not null,
  "body"       text,
  "link"       text,
  "isRead"     boolean not null default false,
  "createdAt"  timestamptz not null default now()
);
create index if not exists "Notification_employeeId_isRead_idx" on "Notification"("employeeId","isRead");

-- ----------------------------- Audit ---------------------------------------
create table if not exists "ActivityLog" (
  "id"         text primary key default gen_random_uuid()::text,
  "actorId"    text not null references "User"("id") on delete cascade,
  "action"     text not null,
  "entityType" text not null,
  "entityId"   text not null,
  "meta"       jsonb,
  "createdAt"  timestamptz not null default now()
);
create index if not exists "ActivityLog_entityType_entityId_idx" on "ActivityLog"("entityType","entityId");
create index if not exists "ActivityLog_actorId_idx" on "ActivityLog"("actorId");

-- ----------------------------- Projects ------------------------------------
do $$ begin
  create type "ProjectStatus" as enum ('PLANNING','ACTIVE','ON_HOLD','COMPLETED','CANCELLED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type "MilestoneStatus" as enum ('UPCOMING','IN_PROGRESS','COMPLETED');
exception when duplicate_object then null; end $$;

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

-- ----------------------------- updatedAt triggers --------------------------
create or replace function set_updated_at() returns trigger as $$
begin
  new."updatedAt" = now();
  return new;
end; $$ language plpgsql;

do $$ begin
  create trigger user_set_updated_at     before update on "User"     for each row execute function set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger employee_set_updated_at before update on "Employee" for each row execute function set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger task_set_updated_at     before update on "Task"     for each row execute function set_updated_at();
exception when duplicate_object then null; end $$;
do $$ begin
  create trigger project_set_updated_at  before update on "Project"  for each row execute function set_updated_at();
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- NOTE ON RLS: This app authenticates via NextAuth (not Supabase Auth) and
-- talks to the DB through Prisma using the service/pooler connection, so access
-- control is enforced in the application layer (lib/rbac.ts). If you also expose
-- these tables through the Supabase auto REST/realtime APIs, enable RLS and add
-- policies, e.g.:
--   alter table "Task" enable row level security;
-- Otherwise leave RLS off and keep the database reachable only via the app.
-- ============================================================================
