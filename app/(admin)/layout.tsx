import type { ReactNode } from "react";

import Sidebar from "@/components/Sidebar";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-brand-950">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-tl-3xl border-l border-t border-white/10 bg-canvas shadow-2xl">
        <header className="flex h-14 shrink-0 items-center justify-end gap-3 rounded-tl-3xl border-b border-line/80 bg-gradient-to-r from-brand-50/70 via-surface to-surface px-6">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
          <span className="text-sm text-slate-500">Production</span>
          <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-200">
            Console
          </span>
        </header>
        <main className="flex-1 min-h-0 overflow-y-auto px-6 py-6">
          <div className="mx-auto max-w-7xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
