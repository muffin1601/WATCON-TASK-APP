# Module Workflows — Watcon Task Manager

How each module works, end to end. Every mutating action is permission-checked
(`lib/rbac.ts`) and audit-logged (`ActivityLog`).

## 1. Authentication & Roles
- **Login** (`/login`): email + password → NextAuth Credentials verifies the bcrypt
  hash → issues a JWT session carrying `userId`, `role`, `employeeId`.
- **Forgot/Reset**: request a link → hashed token (30-min TTL) → set a new password.
- **Change password**: from settings/profile (server action).
- **Roles**: Owner ▸ Admin ▸ Department Head ▸ Manager ▸ Employee. Role gives default
  permissions; the **Permission Matrix** can override per user.
- **Guard**: middleware redirects unauthenticated users to `/login`; each page re-checks
  the session and required permission.

## 2. Dashboard
Role-aware landing:
- **Owner**: employees, departments, active/overdue/completed/in-review tasks, meetings.
- **Admin/Head/Manager**: completion rate + team/task metrics.
- **Employee**: today's meetings, my open/overdue/completed tasks, unread notifications,
  upcoming deadlines.

## 3. Tasks (core)
1. **Create** (perm `CREATE_TASKS`): title, description, priority, dates, department, and
   either **assignees** (Employee Task) or **none** (Department Task — claimable).
   → assignees get a `TASK_ASSIGNED` notification.
2. **Lifecycle**: Pending → In Progress → Review → Completed (or Cancelled). *Overdue* is
   derived (open + past due) — never stored.
3. **Claim**: a department member claims an unassigned Department Task → becomes assignee.
4. **Complete/Reopen**: assignees or `EDIT_TASKS` holders. Completing notifies the assigner.
5. **Reassign / Edit / Delete**: `EDIT_TASKS`/`DELETE_TASKS` or the task's creator.
6. **Collaboration**: comments + activity timeline on every task.
7. **Visibility**: Owner/Admin see all; others see tasks they're assigned, created, or that
   belong to their department.

## 4. Departments
- Admin/Owner (`CREATE_DEPARTMENTS`) create/edit/delete. Each shows member + task counts.
- Employees may belong to **multiple** departments (drives task visibility & claiming).

## 5. Employees / Users
- Admin/Owner create an employee → this provisions a **User login** (hashed password) +
  Employee profile + department links, in one transaction.
- Edit profile, assign departments, set system role, optional password reset.
- **Disable** (keeps history, blocks login) or **Delete** (`DELETE_EMPLOYEES`, cascades the
  login). Self-delete is blocked.

## 6. Permissions (RBAC Matrix) — Settings
- Owner/Admin open **Settings**. For each user × permission, choose **Default / Allow / Deny**.
- *Allow*/*Deny* writes a `UserPermission` override; *Default* removes it (reverts to role).
- Effective permission = role default unless an override exists. The Owner is always full.
- Resolved live by `effectivePermissions()` at every mutation — changes take effect at once.

## 7. Meetings
1. **Schedule** (organiser or admin): title, date, time, location, reminder, and invite
   **individuals and/or whole departments**. Creator is auto-added as a participant.
   → participants get a `MEETING_INVITE` notification.
2. **Views**: month calendar (days with meetings marked), Today / Upcoming / Past lists.
3. **Edit/Delete**: organiser or admin only.
4. **Visibility**: organiser, invitees, and members of invited departments.

## 8. Notifications (real-time)
- Triggers: task assigned/reassigned, task completed (→ assigner), meeting invite.
- Flow: server persists a `Notification` row → pushes it via the **Socket.io** server to the
  recipient's room → the bell badge + a toast update instantly. A 30-second poll is the
  fallback when the socket is offline.
- The bell dropdown is the **Notification Center**: unread highlight, mark one/all read,
  click-through to the linked page.

## 9. Reports & Exports
- `VIEW_REPORTS` opens **Reports**: completion rate, status breakdown, and task counts
  **by department, by employee (with completion bars), by priority**.
- **Export** the task report as **CSV / Excel / PDF** (generated server-side at
  `/api/reports/export`).

## Cross-cutting
- **Audit**: every create/update/delete/status-change writes an `ActivityLog` entry.
- **Realtime**: `server/socket.ts` (run `npm run socket`).
- **Styling**: monochrome design tokens + CSS Modules; lucide icons; mobile-first
  (sidebar → bottom nav on small screens).
