# Database ERD — Watcon Task Manager

PostgreSQL via Prisma. All ids are `cuid`. Soft-delete via `status`/`isActive` where
relevant; hard deletes cascade through join tables.

## Entities & key relations

```
User 1───1 Employee
User *───* Permission        (UserPermission, with allow/deny override)
Role (enum on User)          OWNER|ADMIN|DEPARTMENT_HEAD|MANAGER|EMPLOYEE

Employee *───* Department    (EmployeeDepartment join)
Employee *───1 Designation   (designation is a named row; custom allowed)
Employee 1───* Attendance
Employee 1───* Leave
Employee 1───* Notification
Employee 1───* OvertimeRecord

Department 1───* Task
Department *───* Meeting      (MeetingDepartment join)

Task *───1 Employee (assignedBy)
Task *───* Employee (TaskAssignee join)   -- empty set = department task
Task 1───* TaskComment
Task 1───* TaskAttachment
Task 1───* ActivityLog (polymorphic-ish via entityType/entityId)

Meeting *───1 Employee (createdBy)
Meeting *───* Employee (MeetingParticipant join, with reminder + RSVP)
Meeting 1───* MeetingFile

Leave *───1 Employee (requestedBy)
Leave *───1 Employee (decidedBy, nullable)

ActivityLog *───1 User (actor); entityType+entityId reference any entity.
```

## Enumerations
- `Role`: OWNER, ADMIN, DEPARTMENT_HEAD, MANAGER, EMPLOYEE
- `TaskStatus`: PENDING, IN_PROGRESS, REVIEW, COMPLETED, OVERDUE, CANCELLED
- `Priority`: LOW, MEDIUM, HIGH, CRITICAL
- `TaskType`: EMPLOYEE_TASK, DEPARTMENT_TASK
- `AttendanceStatus`: PRESENT, LATE, HALF_DAY, ABSENT
- `LeaveType`: CASUAL, SICK, PAID, UNPAID
- `LeaveStatus`: PENDING, APPROVED, REJECTED
- `NotificationType`: TASK_ASSIGNED, TASK_UPDATED, TASK_COMPLETED,
  MEETING_REMINDER, LEAVE_APPROVED, LEAVE_REJECTED
- `EmployeeStatus`: ACTIVE, DISABLED

## Notes
- **Overdue** is not stored; computed at read time and may be materialized by a cron.
- **Permission matrix**: role gives defaults; `UserPermission(allow:boolean)` rows
  override per user. Effective = roleDefault unless an override row exists.
- **Attendance** stores `checkInAt`, `checkInLat/Lng`, `checkInPhotoUrl` (and check-out
  equivalents), `workedMinutes`, derived `status`.
- See `prisma/schema.prisma` for the authoritative definition.
