"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useState } from "react";
import {
  Award,
  Bell,
  Building2,
  CalendarClock,
  CreditCard,
  Database,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Users,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", group: "Overview", icon: LayoutDashboard },
  { href: "/users", label: "Users", group: "Access", icon: Users },
  { href: "/partners", label: "Partners", group: "Access", icon: Building2 },
  { href: "/roles", label: "Roles", group: "Access", icon: ShieldCheck },
  { href: "/user-configs", label: "User Configs", group: "Access", icon: SlidersHorizontal },
  { href: "/plans", label: "Plans", group: "Billing", icon: Package },
  { href: "/orders", label: "Orders", group: "Billing", icon: ShoppingCart },
  { href: "/wallet", label: "Wallet", group: "Billing", icon: Wallet },
  { href: "/payments", label: "Payments", group: "Billing", icon: CreditCard },
  { href: "/entitlements", label: "Entitlements", group: "Billing", icon: Award },
  { href: "/grace", label: "Grace", group: "Billing", icon: CalendarClock },
  { href: "/partner-meta", label: "Partner Meta", group: "Platform", icon: Database },
  { href: "/api-keys", label: "API Keys", group: "Platform", icon: KeyRound },
  { href: "/notifications", label: "Notifications", group: "Platform", icon: Bell },
  { href: "/audit-logs", label: "Audit Logs", group: "Platform", icon: ScrollText },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [isExpanded, setIsExpanded] = useState(true);

  const handleLogout = () => {
    void signOut({ callbackUrl: "/login" });
  };

  const groups = NAV.reduce<Record<string, typeof NAV>>((acc, item) => {
    (acc[item.group] ??= []).push(item);
    return acc;
  }, {});

  const userInitial = (session?.user?.name?.[0] || session?.user?.email?.[0] || "S").toUpperCase();

  return (
    <TooltipProvider delayDuration={100}>
      <aside
        className={cn(
          "flex h-full shrink-0 flex-col border-r border-white/10 bg-brand-950 text-slate-300 transition-[width] duration-300 ease-in-out",
          isExpanded ? "w-64" : "w-[72px]",
        )}
      >
        {/* Header */}
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b border-white/10 px-3",
            isExpanded ? "justify-between" : "justify-center",
          )}
        >
          {isExpanded ? (
            <>
              <div className="flex items-center gap-2.5 overflow-hidden">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white shadow-sm">
                  CC
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white leading-tight">
                    Console Core
                  </p>
                  <p className="truncate text-[11px] text-brand-300">Administration</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setIsExpanded(false)}
                className="text-brand-300 hover:bg-white/10 hover:text-white shrink-0"
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsExpanded(true)}
              className="group relative h-9 w-9 text-brand-300 hover:bg-white/10 hover:text-white"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-600 text-xs font-bold text-white group-hover:hidden shadow-sm">
                CC
              </span>
              <PanelLeftOpen className="hidden h-4 w-4 text-white group-hover:block" />
            </Button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 min-h-0 space-y-4 overflow-y-auto px-2 py-4 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {Object.entries(groups).map(([group, items], groupIndex) => (
            <div key={group}>
              {isExpanded ? (
                <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand-300/80">
                  {group}
                </p>
              ) : (
                groupIndex > 0 && <div className="mx-2 my-2 border-t border-white/10" />
              )}
              <ul className="space-y-1">
                {items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;

                  if (isExpanded) {
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                            active
                              ? "bg-brand-600 font-medium text-white shadow-sm"
                              : "text-slate-300 hover:bg-white/10 hover:text-white",
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      </li>
                    );
                  }

                  return (
                    <li key={item.href}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Link
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex h-9 w-9 items-center justify-center rounded-md mx-auto transition-colors",
                              active
                                ? "bg-brand-600 text-white shadow-sm font-medium"
                                : "text-slate-300 hover:bg-white/10 hover:text-white",
                            )}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="sr-only">{item.label}</span>
                          </Link>
                        </TooltipTrigger>
                        <TooltipContent side="right" sideOffset={12}>
                          {item.label}
                        </TooltipContent>
                      </Tooltip>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-white/10 p-2.5">
          {isExpanded ? (
            <>
              <div className="mb-2.5 flex items-center gap-2.5 px-1.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-800 text-xs font-semibold text-white ring-1 ring-white/20">
                  {userInitial}
                </div>
                <div className="min-w-0 flex-1">
                  {session?.user?.name && (
                    <p className="truncate text-xs font-semibold text-white">{session.user.name}</p>
                  )}
                  <p className="truncate text-[11px] text-brand-300/80">
                    {session?.user?.email || "Signed in as superadmin"}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="w-full justify-start gap-2 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </Button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    tabIndex={0}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-800 text-xs font-semibold text-white ring-1 ring-white/20 cursor-default"
                    aria-label={session?.user?.name || session?.user?.email || "Superadmin"}
                  >
                    {userInitial}
                  </div>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={12}>
                  {session?.user?.name || session?.user?.email || "Superadmin"}
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={handleLogout}
                    className="h-8 w-8 text-slate-300 hover:bg-white/10 hover:text-white"
                    aria-label="Logout"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="sr-only">Logout</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={12}>
                  Logout
                </TooltipContent>
              </Tooltip>
            </div>
          )}
        </div>
      </aside>
    </TooltipProvider>
  );
}
