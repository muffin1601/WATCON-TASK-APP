import type { Role } from "@prisma/client";
import {
  LayoutDashboard,
  CheckSquare,
  FolderKanban,
  CalendarDays,
  Building2,
  Users,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  roles?: Role[]; // undefined = all roles
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  {
    href: "/projects",
    label: "Projects",
    icon: FolderKanban,
    roles: ["OWNER", "ADMIN", "DEPARTMENT_HEAD", "MANAGER"],
  },
  { href: "/meetings", label: "Meetings", icon: CalendarDays },
  {
    href: "/departments",
    label: "Departments",
    icon: Building2,
    roles: ["OWNER", "ADMIN", "DEPARTMENT_HEAD"],
  },
  {
    href: "/employees",
    label: "Employees",
    icon: Users,
    roles: ["OWNER", "ADMIN"],
  },
  {
    href: "/reports",
    label: "Reports",
    icon: BarChart3,
    roles: ["OWNER", "ADMIN", "DEPARTMENT_HEAD", "MANAGER"],
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
    roles: ["OWNER", "ADMIN"],
  },
];

export function navForRole(role: Role): NavItem[] {
  return NAV_ITEMS.filter((i) => !i.roles || i.roles.includes(role));
}
