# Software Requirements Specification — Watcon Task Manager

**Version:** 1.0 · **Date:** 2026-06-09 · **Owner:** report@watcon.net

## 1. Purpose
A production SaaS task-management + lightweight-HR platform for Watcon International,
replacing four localStorage HTML prototypes (`taskflow`, `aquatask`, `watcon-live`,
`watcon-hr`) with a multi-tenant-ready, role-based, real-time web application.

## 2. Scope
Single-organization (Watcon) deployment, architected so a `Tenant`/`Organization`
boundary can be introduced later. Web + installable PWA (mobile-first).

## 3. Roles (RBAC)
| Role | Intent |
|------|--------|
| OWNER | Full control of everything incl. permission matrix |
| ADMIN | Org administration, employees, departments, reports |
| DEPARTMENT_HEAD | Manage own department(s) tasks/members |
| MANAGER | Assign & track tasks for their team |
| EMPLOYEE | Own tasks, attendance, leave, meetings |

Effective access = role defaults **overridable** by a per-user permission matrix.

## 4. Functional Requirements (by module)

### 4.1 Authentication
- Email/password login (NextAuth Credentials), logout, forgot/reset password
  (token email), change password, server-side session, RBAC guards on every route.

### 4.2 Dashboard (role-aware)
- Owner: total employees, departments, active/overdue/completed tasks, attendance
  today, meetings today, pending leave requests.
- Admin: team performance, task-completion rate, attendance status, dept analytics.
- Employee: my tasks, today's meetings, today's attendance, upcoming deadlines,
  notifications.

### 4.3 Tasks
- Fields: title, description, priority(L/M/H/Critical), status(Pending/InProgress/
  Review/Completed/Overdue/Cancelled), startDate, dueDate, completionDate,
  assignedBy, assignedTo[], department, attachments[], comments[], activity[].
- Types: EMPLOYEE_TASK (assignees) and DEPARTMENT_TASK (no assignee, claimable).
- Actions: create, edit, delete, reassign, claim, mark complete, reopen, comment,
  upload files, view timeline. Overdue is derived (status≠done && dueDate<now).

### 4.4 Departments
- CRUD by Admin/Owner. Examples: Operations, Sales, Accounts, HR, Marketing,
  Procurement. Employees may belong to **multiple** departments (many-to-many).

### 4.5 Employees
- Fields: employeeId, name, email, phone, password, designation, departments[],
  joiningDate, status, profilePhoto. Custom designations supported.
- Actions: create, edit, disable, delete, assign departments, assign permissions.

### 4.6 Permissions (RBAC matrix)
- Configurable matrix of permission keys (CREATE_TASKS, DELETE_TASKS, EDIT_TASKS,
  CREATE_EMPLOYEES, DELETE_EMPLOYEES, CREATE_DEPARTMENTS, APPROVE_LEAVES,
  VIEW_REPORTS, MANAGE_ATTENDANCE, MANAGE_PAYROLL, …). Owner controls all.

### 4.7 Meetings
- CRUD, invite employees and/or departments. Fields: title, description, date, time,
  location, participants. Reminders: 15m/30m/1h/1d/custom. Views: today, upcoming,
  calendar.

### 4.8 Attendance
- Check-in/out with time, geolocation, selfie photo. Settings: workStart, workEnd,
  graceMinutes, tolerance. Status: Present/Late/HalfDay/Absent (derived).

### 4.9 Leave
- Types: Casual/Sick/Paid/Unpaid. Apply/approve/reject. Track allowed/used/remaining.

### 4.10 Overtime
- Per employee: rate-per-minute, OT hours, OT cost = (worked − shift) × rate.

### 4.11 Notifications
- Real-time via Socket.io: task assigned/updated/completed, meeting reminder,
  leave approved/rejected. Notification center + unread count.

### 4.12 Reporting
- Task (by employee/department/status/date-range), attendance, leave, meeting reports.
- Export PDF / Excel / CSV.

### 4.13 Files
- Task attachments, employee documents, meeting files via a storage abstraction
  (local adapter now, swappable to UploadThing/S3).

## 5. Non-Functional
- Strict TypeScript, no `any`. Next.js 15 App Router + RSC. PostgreSQL + Prisma.
- Mobile-first responsive, CSS Modules + CSS variables only (no Tailwind/UI kits).
- PWA installable + offline shell. Optimistic UI via TanStack Query + Zustand.
- Validation: Zod schemas shared client/server. Forms: React Hook Form.
- Audit trail via ActivityLog on all mutating actions.

## 6. Out of scope (v1)
Multi-currency payroll, biometric devices, mobile native apps, SSO/SAML.
