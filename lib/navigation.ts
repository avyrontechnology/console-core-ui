import {
  Award,
  Bell,
  Building2,
  CalendarClock,
  CreditCard,
  Database,
  KeyRound,
  LayoutDashboard,
  Package,
  ScrollText,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavGroup = "Overview" | "Access" | "Billing" | "Platform";

export interface AdminNavItem {
  href: string;
  label: string;
  group: NavGroup;
  icon: LucideIcon;
  subRoutes?: Record<string, string>;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { href: "/dashboard", label: "Dashboard", group: "Overview", icon: LayoutDashboard },
  {
    href: "/users",
    label: "Users",
    group: "Access",
    icon: Users,
    subRoutes: { new: "New user" },
  },
  {
    href: "/partners",
    label: "Partners",
    group: "Access",
    icon: Building2,
    subRoutes: { new: "New partner" },
  },
  {
    href: "/roles",
    label: "Roles",
    group: "Access",
    icon: ShieldCheck,
    subRoutes: { new: "New role", matrix: "Permission matrix" },
  },
  { href: "/user-configs", label: "User Configs", group: "Access", icon: SlidersHorizontal },
  {
    href: "/plans",
    label: "Plans",
    group: "Billing",
    icon: Package,
    subRoutes: { new: "New plan", modules: "Modules" },
  },
  {
    href: "/orders",
    label: "Orders",
    group: "Billing",
    icon: ShoppingCart,
    subRoutes: { new: "New manual order", validate: "Validate payment" },
  },
  { href: "/wallet", label: "Wallet", group: "Billing", icon: Wallet },
  { href: "/payments", label: "Payments", group: "Billing", icon: CreditCard },
  { href: "/entitlements", label: "Entitlements", group: "Billing", icon: Award },
  { href: "/grace", label: "Grace", group: "Billing", icon: CalendarClock },
  { href: "/partner-meta", label: "Partner Meta", group: "Platform", icon: Database },
  { href: "/api-keys", label: "API Keys", group: "Platform", icon: KeyRound },
  { href: "/notifications", label: "Notifications", group: "Platform", icon: Bell },
  { href: "/audit-logs", label: "Audit Logs", group: "Platform", icon: ScrollText },
];

export interface ResolvedAdminModule {
  module: AdminNavItem;
  subLabel: string | null;
}

/** Resolve the active sidebar module and optional sub-route label for a pathname. */
export function resolveAdminModule(pathname: string): ResolvedAdminModule | null {
  const matched = ADMIN_NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  if (!matched) return null;

  if (pathname === matched.href) {
    return { module: matched, subLabel: null };
  }

  const segment = pathname.slice(matched.href.length + 1).split("/")[0] ?? "";
  const subLabel = segment ? (matched.subRoutes?.[segment] ?? "Details") : null;
  return { module: matched, subLabel };
}
