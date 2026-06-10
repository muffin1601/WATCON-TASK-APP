import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const PERMISSIONS = [
  { key: "CREATE_TASKS", label: "Create Tasks", category: "Tasks" },
  { key: "EDIT_TASKS", label: "Edit Tasks", category: "Tasks" },
  { key: "DELETE_TASKS", label: "Delete Tasks", category: "Tasks" },
  { key: "CREATE_EMPLOYEES", label: "Create Employees", category: "Employees" },
  { key: "DELETE_EMPLOYEES", label: "Delete Employees", category: "Employees" },
  { key: "CREATE_DEPARTMENTS", label: "Create Departments", category: "Departments" },
  { key: "MANAGE_MEETINGS", label: "Manage Meetings", category: "Meetings" },
  { key: "MANAGE_PROJECTS", label: "Manage Projects", category: "Projects" },
  { key: "VIEW_REPORTS", label: "View Reports", category: "Reports" },
];

const DESIGNATIONS = [
  "Owner", "CEO", "COO", "CFO", "Director",
  "Manager", "Team Lead", "Executive", "Employee",
];

const DEPARTMENTS = [
  "Operations", "Sales", "Accounts", "HR", "Marketing", "Procurement",
];

interface SeedPerson {
  name: string;
  email: string;
  role: Role;
  designation: string;
  departments: string[];
}

const TEAM: SeedPerson[] = [
  { name: "Anjuman", email: "anjuman@watcon.net", role: "ADMIN", designation: "Director", departments: ["Operations"] },
  { name: "Deepak", email: "deepak@watcon.net", role: "MANAGER", designation: "Manager", departments: ["Operations", "Procurement"] },
  { name: "Gaytri", email: "gaytri@watcon.net", role: "EMPLOYEE", designation: "Executive", departments: ["Marketing"] },
  { name: "Harish", email: "harish@watcon.net", role: "DEPARTMENT_HEAD", designation: "Team Lead", departments: ["Sales"] },
  { name: "Kulamani", email: "kulamani@watcon.net", role: "EMPLOYEE", designation: "Executive", departments: ["Operations"] },
  { name: "Manisha", email: "manisha@watcon.net", role: "EMPLOYEE", designation: "Executive", departments: ["HR"] },
  { name: "Mukesh Accounts", email: "mukesh.accounts@watcon.net", role: "MANAGER", designation: "Manager", departments: ["Accounts"] },
  { name: "Mukesh Quotes", email: "mukesh.quotes@watcon.net", role: "EMPLOYEE", designation: "Executive", departments: ["Sales", "Procurement"] },
  { name: "Nitika", email: "nitika@watcon.net", role: "EMPLOYEE", designation: "Executive", departments: ["Marketing"] },
  { name: "Sanjeev", email: "sanjeev@watcon.net", role: "DEPARTMENT_HEAD", designation: "Team Lead", departments: ["Procurement"] },
  { name: "Sunita", email: "sunita@watcon.net", role: "EMPLOYEE", designation: "Executive", departments: ["HR", "Accounts"] },
];

async function main() {
  for (const p of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key: p.key },
      update: { label: p.label, category: p.category },
      create: p,
    });
  }
  for (const title of DESIGNATIONS) {
    await prisma.designation.upsert({ where: { title }, update: {}, create: { title } });
  }
  for (const name of DEPARTMENTS) {
    await prisma.department.upsert({ where: { name }, update: {}, create: { name } });
  }

  const designations = await prisma.designation.findMany();
  const departments = await prisma.department.findMany();
  const desigId = (t: string) => designations.find((d) => d.title === t)?.id ?? null;
  const deptId = (n: string) => departments.find((d) => d.name === n)?.id ?? null;

  // Owner
  const ownerEmail = process.env.SEED_OWNER_EMAIL ?? "report@watcon.net";
  const ownerPassword = process.env.SEED_OWNER_PASSWORD ?? "ChangeMe123!";
  const ownerUser = await prisma.user.upsert({
    where: { email: ownerEmail },
    update: { role: Role.OWNER, passwordHash: await bcrypt.hash(ownerPassword, 10) },
    create: { email: ownerEmail, role: Role.OWNER, passwordHash: await bcrypt.hash(ownerPassword, 10) },
  });
  await prisma.employee.upsert({
    where: { userId: ownerUser.id },
    update: {},
    create: {
      userId: ownerUser.id,
      employeeCode: "WC-0001",
      name: "Admin",
      designationId: desigId("Owner"),
      joiningDate: new Date("2020-01-01"),
    },
  });

  const perms = await prisma.permission.findMany();
  for (const perm of perms) {
    await prisma.userPermission.upsert({
      where: { userId_permissionId: { userId: ownerUser.id, permissionId: perm.id } },
      update: { allow: true },
      create: { userId: ownerUser.id, permissionId: perm.id, allow: true },
    });
  }

  // Demo team
  const demoPasswordHash = await bcrypt.hash("watcon123", 10);
  const employeeIds: Record<string, string> = {};
  let code = 2;
  for (const person of TEAM) {
    const user = await prisma.user.upsert({
      where: { email: person.email },
      update: { role: person.role },
      create: { email: person.email, role: person.role, passwordHash: demoPasswordHash },
    });
    const employee = await prisma.employee.upsert({
      where: { userId: user.id },
      update: { name: person.name, designationId: desigId(person.designation) },
      create: {
        userId: user.id,
        employeeCode: `WC-${String(code).padStart(4, "0")}`,
        name: person.name,
        designationId: desigId(person.designation),
        joiningDate: new Date("2023-06-01"),
      },
    });
    employeeIds[person.name] = employee.id;
    code += 1;

    for (const dn of person.departments) {
      const id = deptId(dn);
      if (!id) continue;
      await prisma.employeeDepartment.upsert({
        where: { employeeId_departmentId: { employeeId: employee.id, departmentId: id } },
        update: {},
        create: { employeeId: employee.id, departmentId: id, isHead: person.role === "DEPARTMENT_HEAD" },
      });
    }
  }

  const eid = (n: string): string => {
    const v = employeeIds[n];
    if (!v) throw new Error(`Seed: unknown employee "${n}"`);
    return v;
  };

  // Demo tasks (idempotent guard: only seed if none exist yet)
  const taskCount = await prisma.task.count();
  if (taskCount === 0) {
    const owner = await prisma.employee.findFirst({ where: { name: "Admin" } });
    const assignerId = owner?.id ?? eid("Anjuman");
    const day = (n: number) => new Date(Date.now() + n * 86400000);

    await prisma.task.create({
      data: {
        title: "Prepare Q3 sales quotations for Birla project",
        description: "Compile pricing and submit quotations to the client.",
        priority: "HIGH",
        status: "IN_PROGRESS",
        type: "EMPLOYEE_TASK",
        departmentId: deptId("Sales"),
        assignedById: assignerId,
        startDate: day(-2),
        dueDate: day(3),
        assignees: { create: [{ employeeId: eid("Mukesh Quotes") }, { employeeId: eid("Harish") }] },
      },
    });
    await prisma.task.create({
      data: {
        title: "Reconcile vendor invoices for June",
        priority: "MEDIUM",
        status: "PENDING",
        type: "EMPLOYEE_TASK",
        departmentId: deptId("Accounts"),
        assignedById: assignerId,
        dueDate: day(5),
        assignees: { create: [{ employeeId: eid("Mukesh Accounts") }, { employeeId: eid("Sunita") }] },
      },
    });
    await prisma.task.create({
      data: {
        title: "Site inspection report — Phase 2",
        priority: "CRITICAL",
        status: "OVERDUE",
        type: "EMPLOYEE_TASK",
        departmentId: deptId("Operations"),
        assignedById: assignerId,
        dueDate: day(-1),
        assignees: { create: [{ employeeId: eid("Deepak") }] },
      },
    });
    await prisma.task.create({
      data: {
        title: "Draft new social media campaign",
        priority: "LOW",
        status: "REVIEW",
        type: "EMPLOYEE_TASK",
        departmentId: deptId("Marketing"),
        assignedById: assignerId,
        dueDate: day(7),
        assignees: { create: [{ employeeId: eid("Gaytri") }, { employeeId: eid("Nitika") }] },
      },
    });
    await prisma.task.create({
      data: {
        title: "Update procurement vendor master list",
        description: "Open department task — any Procurement member can claim.",
        priority: "MEDIUM",
        status: "PENDING",
        type: "DEPARTMENT_TASK",
        departmentId: deptId("Procurement"),
        assignedById: assignerId,
        dueDate: day(4),
      },
    });
    await prisma.task.create({
      data: {
        title: "Onboard two new HR hires",
        priority: "MEDIUM",
        status: "COMPLETED",
        type: "EMPLOYEE_TASK",
        departmentId: deptId("HR"),
        assignedById: assignerId,
        completionDate: new Date(),
        dueDate: day(-3),
        assignees: { create: [{ employeeId: eid("Manisha") }] },
      },
    });
  }

  // Demo meeting (today)
  const meetingCount = await prisma.meeting.count();
  if (meetingCount === 0) {
    const organiser = eid("Anjuman");
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    await prisma.meeting.create({
      data: {
        title: "Weekly Operations Sync",
        description: "Review open tasks and blockers across departments.",
        date: today,
        time: "10:30",
        location: "Conference Room A",
        createdById: organiser,
        participants: {
          create: [
            { employeeId: organiser, reminderMins: 60 },
            { employeeId: eid("Deepak"), reminderMins: 30 },
            { employeeId: eid("Harish"), reminderMins: 30 },
            { employeeId: eid("Sunita"), reminderMins: 15 },
          ],
        },
        departments: { create: [{ departmentId: deptId("Operations")! }] },
      },
    });
  }

  // Demo projects (idempotent guard: only seed if none exist yet)
  const projectCount = await prisma.project.count();
  if (projectCount === 0) {
    const day = (n: number) => new Date(Date.now() + n * 86400000);

    const birla = await prisma.project.create({
      data: {
        code: "PRJ-0001",
        name: "Birla Industrial Water Treatment Plant",
        description: "Design, procurement and commissioning of the Phase 2 treatment line.",
        status: "ACTIVE",
        priority: "HIGH",
        color: "#2563eb",
        startDate: day(-30),
        dueDate: day(60),
        budget: "4500000.00",
        departmentId: deptId("Operations"),
        leadId: eid("Deepak"),
        members: {
          create: [
            { employeeId: eid("Deepak"), role: "LEAD" },
            { employeeId: eid("Harish"), role: "MEMBER" },
            { employeeId: eid("Mukesh Quotes"), role: "MEMBER" },
          ],
        },
        milestones: {
          create: [
            { name: "Quotations submitted", dueDate: day(3), status: "IN_PROGRESS", order: 0 },
            { name: "Procurement complete", dueDate: day(25), status: "UPCOMING", order: 1 },
            { name: "Commissioning sign-off", dueDate: day(58), status: "UPCOMING", order: 2 },
          ],
        },
      },
    });

    await prisma.project.create({
      data: {
        code: "PRJ-0002",
        name: "FY24 HR Onboarding Revamp",
        description: "Standardise onboarding across departments with new checklists.",
        status: "PLANNING",
        priority: "MEDIUM",
        color: "#16a34a",
        startDate: day(-5),
        dueDate: day(45),
        departmentId: deptId("HR"),
        leadId: eid("Manisha"),
        members: { create: [{ employeeId: eid("Manisha"), role: "LEAD" }] },
      },
    });

    // Link the Birla-related sales task to the project + its first milestone.
    const firstMilestone = await prisma.milestone.findFirst({
      where: { projectId: birla.id },
      orderBy: { order: "asc" },
    });
    await prisma.task.updateMany({
      where: { title: { contains: "Birla" } },
      data: { projectId: birla.id, milestoneId: firstMilestone?.id ?? null },
    });
  }

  // eslint-disable-next-line no-console
  console.log(`Seed complete. Owner: ${ownerEmail} · Demo users password: watcon123`);
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
