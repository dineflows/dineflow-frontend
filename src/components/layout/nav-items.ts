import { CreditCard, TrendingUp, ChefHat, ClipboardList, ShoppingCart, Armchair, LayoutDashboard, Users, UtensilsCrossed, Settings, type LucideIcon } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown only when the user has at least one of these permissions. */
  anyOf?: string[];
};

export const navItems: NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/pos", label: "POS", icon: ShoppingCart, anyOf: ["order.create"] },
  { href: "/orders", label: "Orders", icon: ClipboardList, anyOf: ["order.view"] },
  { href: "/kitchen", label: "Kitchen", icon: ChefHat, anyOf: ["kitchen.view"] },
  { href: "/reports", label: "Reports", icon: TrendingUp, anyOf: ["report.view"] },
  { href: "/plan", label: "Plan & usage", icon: CreditCard, anyOf: ["subscription.view"] },
  { href: "/tables", label: "Tables", icon: Armchair, anyOf: ["table.view", "table.manage"] },
  { href: "/menu", label: "Menu", icon: UtensilsCrossed, anyOf: ["menu.view", "menu.manage"] },
  { href: "/customers", label: "Customers", icon: Users, anyOf: ["customer.view", "customer.manage"] },
    { href: "/settings", label: "Settings", icon: Settings, anyOf: ["tenant.manage", "settings.manage"] },
];
