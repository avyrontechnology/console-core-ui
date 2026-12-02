"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { resolveAdminModule } from "@/lib/navigation";

export default function AdminTopbar() {
  const pathname = usePathname() ?? "";
  const resolved = resolveAdminModule(pathname);
  const Icon = resolved?.module.icon;

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 rounded-tl-3xl border-b border-line/80 bg-gradient-to-r from-brand-50/70 via-surface to-surface px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        {resolved && Icon ? (
          <>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-200/80">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="hidden text-xs font-medium text-slate-400 sm:inline">
                {resolved.module.group}
              </span>
              <ChevronRight
                className="hidden size-3.5 shrink-0 text-slate-300 sm:inline"
                aria-hidden="true"
              />
              {resolved.subLabel ? (
                <>
                  <Link
                    href={resolved.module.href}
                    className="truncate text-sm font-semibold tracking-tight text-slate-900 transition-colors hover:text-brand-600"
                  >
                    {resolved.module.label}
                  </Link>
                  <ChevronRight className="size-3.5 shrink-0 text-slate-300" aria-hidden="true" />
                  <span className="truncate text-xs font-medium text-slate-500">
                    {resolved.subLabel}
                  </span>
                </>
              ) : (
                <h1 className="truncate text-base font-semibold tracking-tight text-slate-900">
                  {resolved.module.label}
                </h1>
              )}
            </div>
          </>
        ) : (
          <span className="text-sm font-semibold tracking-tight text-slate-900">Console Core</span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
        <span className="hidden text-sm text-slate-500 sm:inline">Production</span>
        <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200">
          Console
        </span>
      </div>
    </header>
  );
}
