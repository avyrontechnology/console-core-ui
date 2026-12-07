"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";

import ProtectedRoute from "@/components/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/PageHeader";
import { RoleForm } from "@/features/rbac/components/RoleForm";
import { useCreateRole } from "@/features/rbac/hooks";

function NewRoleContent() {
  const router = useRouter();
  const { create, isSaving, error } = useCreateRole();

  return (
    <div className="space-y-5">
      <div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          asChild
          className="-ml-2 text-slate-600 hover:text-slate-900"
        >
          <Link href="/roles">
            <ArrowLeft className="size-3.5" />
            Back to Roles
          </Link>
        </Button>
      </div>

      <PageHeader
        title="New role"
        description="Define an access role with seniority hierarchy, identifier slug, and internal scope."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="border-b border-stone-200/70">
            <CardTitle className="text-base font-semibold text-slate-900">
              Role definition
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Fields below are validated against backend RBAC role constraints.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <RoleForm
              mode="create"
              isSaving={isSaving}
              serverError={error}
              cancelHref="/roles"
              onSubmit={async (values) => {
                try {
                  await create(values);
                  router.push("/roles");
                } catch {
                  // Hook error state surfaces via serverError Alert.
                }
              }}
            />
          </CardContent>
        </Card>

        <Card className="h-fit lg:col-span-1">
          <CardHeader>
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-200/70">
                <ShieldCheck className="size-4" />
              </span>
              <CardTitle className="text-sm font-semibold text-slate-900">
                Role &amp; hierarchy guide
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-slate-600">
            <p className="leading-relaxed">
              Seniority hierarchy determines which roles can manage users or configure lower-tier
              permissions across the console.
            </p>
            <div className="rounded-xl border border-stone-200/80 bg-stone-50/70 p-3 text-[11px] text-slate-500">
              <p className="font-semibold text-slate-700">Hierarchy reference</p>
              <p className="mt-1 font-mono">-1 · System Admin (platform root)</p>
              <p className="mt-0.5 font-mono">0 · Super Admin (full org)</p>
              <p className="mt-0.5 font-mono">1–5 · Maintainer / Manager</p>
              <p className="mt-0.5 font-mono">6+ · Viewer / Read-only</p>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/60 p-3 text-[11px] text-emerald-900">
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
              <p>
                After creating the role, open its detail workspace to configure partner-scoped
                action permissions.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function NewRolePage() {
  return (
    <ProtectedRoute requiredPermission="console:create_role">
      <NewRoleContent />
    </ProtectedRoute>
  );
}
