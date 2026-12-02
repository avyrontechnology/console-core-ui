import type { ReactNode } from "react";

import AdminTopbar from "@/components/AdminTopbar";
import Sidebar from "@/components/Sidebar";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-brand-950">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-tl-3xl border-l border-t border-white/10 bg-canvas shadow-2xl">
        <AdminTopbar />
        <main className="flex-1 min-h-0 overflow-y-auto px-6 py-6">
          <div className="mx-auto max-w-7xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
