import { Armchair, LayoutDashboard, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown only when the user has at least one of these permissions. */
  anyOf?: string[];
};

export const navItems: NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/tables", label: "Tables", icon: Armchair, anyOf: ["table.view", "table.manage"] },
];
