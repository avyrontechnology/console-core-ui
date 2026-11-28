import { Activity, Layers, ShieldCheck, Terminal } from "lucide-react";
import { Suspense } from "react";

import LoginForm from "@/components/LoginForm";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function LoginCardFallback() {
  return (
    <Card className="w-full max-w-md border-border/40 p-6">
      <CardContent className="space-y-4 pt-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#faf7f2] via-[#f5efe6] to-[#ebe3d5] text-stone-800">
      {/* Subtle pastel ambient lighting effects */}
      <div className="pointer-events-none absolute -top-40 -left-40 size-[36rem] rounded-full bg-amber-200/40 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 size-[36rem] rounded-full bg-rose-200/35 blur-[140px]" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 size-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-100/30 blur-[150px]" />

      <div className="relative z-10 grid min-h-screen w-full max-w-6xl grid-cols-1 items-center px-4 py-8 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Left Column: Brand & Platform Showcase */}
        <section className="hidden flex-col justify-center space-y-8 py-12 lg:col-span-7 lg:flex">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-brand-600 font-bold text-white shadow-md shadow-brand-500/25">
                <Terminal className="size-5" />
              </span>
              <span className="font-semibold text-lg tracking-tight text-stone-900">
                Avyron Console
              </span>
              <Badge
                variant="secondary"
                className="border border-amber-200/80 bg-amber-100/70 text-[0.625rem] font-medium text-amber-900"
              >
                Enterprise v1.0
              </Badge>
            </div>

            <h1 className="font-extrabold text-3xl text-stone-900 tracking-tight sm:text-4xl">
              Centralized Control Plane for Modern Enterprises
            </h1>
            <p className="max-w-xl text-stone-600 text-sm leading-relaxed">
              Manage organizations, provision partner licenses, configure granular RBAC permissions,
              and inspect real-time audit telemetry across your distributed infrastructure.
            </p>
          </div>

          {/* Capabilities Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-stone-200/80 bg-white/70 p-4 shadow-[0_4px_20px_-2px_rgba(215,200,185,0.25)] backdrop-blur-md transition-all hover:bg-white/90">
              <div className="mb-2.5 flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-blue-500/10">
                <Layers className="size-4" />
              </div>
              <h2 className="font-semibold text-xs text-stone-800">Multi-Tenant Engine</h2>
              <p className="mt-1 text-[0.6875rem] text-stone-500 leading-normal">
                Partner accounts, sub-services, and automated license provisioning.
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200/80 bg-white/70 p-4 shadow-[0_4px_20px_-2px_rgba(215,200,185,0.25)] backdrop-blur-md transition-all hover:bg-white/90">
              <div className="mb-2.5 flex size-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-500/10">
                <ShieldCheck className="size-4" />
              </div>
              <h2 className="font-semibold text-xs text-stone-800">Granular RBAC</h2>
              <p className="mt-1 text-[0.6875rem] text-stone-500 leading-normal">
                Role hierarchies and verified permission slugs (console:*).
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200/80 bg-white/70 p-4 shadow-[0_4px_20px_-2px_rgba(215,200,185,0.25)] backdrop-blur-md transition-all hover:bg-white/90">
              <div className="mb-2.5 flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/10">
                <Activity className="size-4" />
              </div>
              <h2 className="font-semibold text-xs text-stone-800">Live Telemetry</h2>
              <p className="mt-1 text-[0.6875rem] text-stone-500 leading-normal">
                Continuous audit logs, user configs, and real-time security events.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2 text-stone-500 text-xs">
            <span className="flex size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
            <span>Systems operational • 99.99% SLA • SOC2 compliant environment</span>
          </div>
        </section>

        {/* Right Column: Authentication Form Card */}
        <section className="flex flex-col items-center justify-center py-6 lg:col-span-5">
          <Suspense fallback={<LoginCardFallback />}>
            <LoginForm />
          </Suspense>
        </section>
      </div>
    </main>
  );
}
