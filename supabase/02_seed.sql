-- ============================================================================
-- Watcon Task Manager — Demo seed data for Supabase
-- Run AFTER 01_schema.sql. Idempotent: safe to re-run.
--
-- Logins:
--   Owner : report@watcon.net      / ChangeMe123!
--   Team  : <name>@watcon.net       / watcon123
--           e.g. anjuman@watcon.net, deepak@watcon.net, sunita@watcon.net …
--
-- Passwords are hashed with pgcrypto's bcrypt (gen_salt('bf')), which the app's
-- bcryptjs verifies natively. CHANGE THESE before any real deployment.
-- ============================================================================

-- ---------- Reference data ----------
insert into "Permission"("key","label","category") values
  ('CREATE_TASKS','Create Tasks','Tasks'),
  ('EDIT_TASKS','Edit Tasks','Tasks'),
  ('DELETE_TASKS','Delete Tasks','Tasks'),
  ('CREATE_EMPLOYEES','Create Employees','Employees'),
  ('DELETE_EMPLOYEES','Delete Employees','Employees'),
  ('CREATE_DEPARTMENTS','Create Departments','Departments'),
  ('MANAGE_MEETINGS','Manage Meetings','Meetings'),
  ('MANAGE_PROJECTS','Manage Projects','Projects'),
  ('VIEW_REPORTS','View Reports','Reports')
on conflict ("key") do nothing;

insert into "Designation"("title") values
  ('Owner'),('CEO'),('COO'),('CFO'),('Director'),
  ('Manager'),('Team Lead'),('Executive'),('Employee')
on conflict ("title") do nothing;

insert into "Department"("name") values
  ('Operations'),('Sales'),('Accounts'),('HR'),('Marketing'),('Procurement')
on conflict ("name") do nothing;

-- ---------- Users ----------
insert into "User"("email","passwordHash","role") values
  ('report@watcon.net',        crypt('ChangeMe123!', gen_salt('bf')), 'OWNER'),
  ('anjuman@watcon.net',       crypt('watcon123',    gen_salt('bf')), 'ADMIN'),
  ('deepak@watcon.net',        crypt('watcon123',    gen_salt('bf')), 'MANAGER'),
  ('gaytri@watcon.net',        crypt('watcon123',    gen_salt('bf')), 'EMPLOYEE'),
  ('harish@watcon.net',        crypt('watcon123',    gen_salt('bf')), 'DEPARTMENT_HEAD'),
  ('kulamani@watcon.net',      crypt('watcon123',    gen_salt('bf')), 'EMPLOYEE'),
  ('manisha@watcon.net',       crypt('watcon123',    gen_salt('bf')), 'EMPLOYEE'),
  ('mukesh.accounts@watcon.net', crypt('watcon123',  gen_salt('bf')), 'MANAGER'),
  ('mukesh.quotes@watcon.net', crypt('watcon123',    gen_salt('bf')), 'EMPLOYEE'),
  ('nitika@watcon.net',        crypt('watcon123',    gen_salt('bf')), 'EMPLOYEE'),
  ('sanjeev@watcon.net',       crypt('watcon123',    gen_salt('bf')), 'DEPARTMENT_HEAD'),
  ('sunita@watcon.net',        crypt('watcon123',    gen_salt('bf')), 'EMPLOYEE')
on conflict ("email") do nothing;

-- ---------- Employees ----------
with people("email","code","name","desig","joindate") as (values
  ('report@watcon.net',        'WC-0001','Admin',          'Owner',     timestamptz '2020-01-01'),
  ('anjuman@watcon.net',       'WC-0002','Anjuman',        'Director',  timestamptz '2023-06-01'),
  ('deepak@watcon.net',        'WC-0003','Deepak',         'Manager',   timestamptz '2023-06-01'),
  ('gaytri@watcon.net',        'WC-0004','Gaytri',         'Executive', timestamptz '2023-06-01'),
  ('harish@watcon.net',        'WC-0005','Harish',         'Team Lead', timestamptz '2023-06-01'),
  ('kulamani@watcon.net',      'WC-0006','Kulamani',       'Executive', timestamptz '2023-06-01'),
  ('manisha@watcon.net',       'WC-0007','Manisha',        'Executive', timestamptz '2023-06-01'),
  ('mukesh.accounts@watcon.net','WC-0008','Mukesh Accounts','Manager',  timestamptz '2023-06-01'),
  ('mukesh.quotes@watcon.net', 'WC-0009','Mukesh Quotes',  'Executive', timestamptz '2023-06-01'),
  ('nitika@watcon.net',        'WC-0010','Nitika',         'Executive', timestamptz '2023-06-01'),
  ('sanjeev@watcon.net',       'WC-0011','Sanjeev',        'Team Lead', timestamptz '2023-06-01'),
  ('sunita@watcon.net',        'WC-0012','Sunita',         'Executive', timestamptz '2023-06-01')
)
insert into "Employee"("employeeCode","userId","name","designationId","joiningDate")
select p."code", u."id", p."name", d."id", p."joindate"
from people p
join "User" u on u."email" = p."email"
left join "Designation" d on d."title" = p."desig"
on conflict ("employeeCode") do nothing;

-- ---------- Owner gets every permission ----------
insert into "UserPermission"("userId","permissionId","allow")
select u."id", pm."id", true
from "User" u cross join "Permission" pm
where u."email" = 'report@watcon.net'
on conflict ("userId","permissionId") do nothing;

-- ---------- Employee ↔ Department links ----------
with links("ename","dname","head") as (values
  ('Anjuman','Operations',false),
  ('Deepak','Operations',false),
  ('Deepak','Procurement',false),
  ('Gaytri','Marketing',false),
  ('Harish','Sales',true),
  ('Kulamani','Operations',false),
  ('Manisha','HR',false),
  ('Mukesh Accounts','Accounts',false),
  ('Mukesh Quotes','Sales',false),
  ('Mukesh Quotes','Procurement',false),
  ('Nitika','Marketing',false),
  ('Sanjeev','Procurement',true),
  ('Sunita','HR',false),
  ('Sunita','Accounts',false)
)
insert into "EmployeeDepartment"("employeeId","departmentId","isHead")
select e."id", d."id", l."head"
from links l
join "Employee" e on e."name" = l."ename"
join "Department" d on d."name" = l."dname"
on conflict ("employeeId","departmentId") do nothing;

-- ---------- Demo tasks (only if none exist) ----------
insert into "Task"("title","description","type","priority","status","departmentId","assignedById","startDate","dueDate","completionDate")
select t."title", t."descr", t."type"::"TaskType", t."prio"::"Priority", t."stat"::"TaskStatus",
       (select "id" from "Department" where "name" = t."dept"),
       (select "id" from "Employee" where "name" = 'Admin'),
       t."start", t."due", t."done"
from (values
  ('Prepare Q3 sales quotations for Birla project','Compile pricing and submit quotations to the client.','EMPLOYEE_TASK','HIGH','IN_PROGRESS','Sales', now() - interval '2 day', now() + interval '3 day', null::timestamptz),
  ('Reconcile vendor invoices for June',null,'EMPLOYEE_TASK','MEDIUM','PENDING','Accounts', null::timestamptz, now() + interval '5 day', null::timestamptz),
  ('Site inspection report — Phase 2',null,'EMPLOYEE_TASK','CRITICAL','OVERDUE','Operations', null::timestamptz, now() - interval '1 day', null::timestamptz),
  ('Draft new social media campaign',null,'EMPLOYEE_TASK','LOW','REVIEW','Marketing', null::timestamptz, now() + interval '7 day', null::timestamptz),
  ('Update procurement vendor master list','Open department task — any Procurement member can claim.','DEPARTMENT_TASK','MEDIUM','PENDING','Procurement', null::timestamptz, now() + interval '4 day', null::timestamptz),
  ('Onboard two new HR hires',null,'EMPLOYEE_TASK','MEDIUM','COMPLETED','HR', null::timestamptz, now() - interval '3 day', now())
) as t("title","descr","type","prio","stat","dept","start","due","done")
where not exists (select 1 from "Task")
  and exists (select 1 from "Employee" where "name" = 'Admin');

-- ---------- Task assignees ----------
with a("ttitle","ename") as (values
  ('Prepare Q3 sales quotations for Birla project','Mukesh Quotes'),
  ('Prepare Q3 sales quotations for Birla project','Harish'),
  ('Reconcile vendor invoices for June','Mukesh Accounts'),
  ('Reconcile vendor invoices for June','Sunita'),
  ('Site inspection report — Phase 2','Deepak'),
  ('Draft new social media campaign','Gaytri'),
  ('Draft new social media campaign','Nitika'),
  ('Onboard two new HR hires','Manisha')
)
insert into "TaskAssignee"("taskId","employeeId")
select tk."id", e."id"
from a
join "Task" tk on tk."title" = a."ttitle"
join "Employee" e on e."name" = a."ename"
on conflict ("taskId","employeeId") do nothing;

-- ---------- Demo meeting today (only if none exist) ----------
insert into "Meeting"("title","description","date","time","location","createdById")
select 'Weekly Operations Sync','Review open tasks and blockers across departments.',
       date_trunc('day', now()), '10:30', 'Conference Room A',
       (select "id" from "Employee" where "name" = 'Anjuman')
where not exists (select 1 from "Meeting")
  and exists (select 1 from "Employee" where "name" = 'Anjuman');

with mp("ename","rmin") as (values
  ('Anjuman',60),('Deepak',30),('Harish',30),('Sunita',15)
)
insert into "MeetingParticipant"("meetingId","employeeId","reminderMins")
select m."id", e."id", mp."rmin"
from mp
join "Meeting" m on m."title" = 'Weekly Operations Sync'
join "Employee" e on e."name" = mp."ename"
on conflict ("meetingId","employeeId") do nothing;

insert into "MeetingDepartment"("meetingId","departmentId")
select m."id", d."id"
from "Meeting" m, "Department" d
where m."title" = 'Weekly Operations Sync' and d."name" = 'Operations'
on conflict ("meetingId","departmentId") do nothing;
