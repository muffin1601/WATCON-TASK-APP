import { prisma } from "@/lib/prisma";

export interface Option {
  id: string;
  name: string;
}

export async function getDepartmentOptions(): Promise<Option[]> {
  return prisma.department.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export async function getEmployeeOptions(): Promise<Option[]> {
  return prisma.employee.findMany({
    where: { status: "ACTIVE" },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export async function getDesignationOptions(): Promise<Option[]> {
  const rows = await prisma.designation.findMany({
    orderBy: { title: "asc" },
    select: { id: true, title: true },
  });
  return rows.map((d) => ({ id: d.id, name: d.title }));
}
