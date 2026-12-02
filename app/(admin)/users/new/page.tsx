"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import ProtectedRoute from "@/components/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/PageHeader";
import { UserForm } from "@/features/users/components/UserForm";
import { useCreateUser, useRoles } from "@/features/users/hooks";

// NOTE: backend user creation rides the public signup endpoint, so there is
// no dedicated admin-create slug yet. Gate on user-listing until the backend
// adds one (tracked: console RBAC gap).
function NewUserContent() {
  const router = useRouter();
  const { data: roles } = useRoles();
  const { create, isSaving, error } = useCreateUser();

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
          <Link href="/users">
            <ArrowLeft className="size-3.5" />
            Back to Users
          </Link>
        </Button>
      </div>

      <PageHeader
        title="New user"
        description="Provision a workspace user with an assigned role and partner organization."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="border-b border-stone-200/70">
            <CardTitle className="text-base font-semibold text-slate-900">
              Account details
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              All fields marked below are validated against backend user constraints.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <UserForm
              roles={roles ?? []}
              isSaving={isSaving}
              serverError={error}
              cancelHref="/users"
              onSubmit={async (values) => {
                await create(values);
                router.push("/users");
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
                Provisioning guide
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-slate-600">
            <p className="leading-relaxed">
              Assign a valid role and partner UUID so the user inherits the exact console RBAC
              permissions on first login.
            </p>
            <div className="rounded-xl border border-stone-200/80 bg-stone-50/70 p-3 text-[11px] text-slate-500">
              <p className="font-semibold text-slate-700">Password policy</p>
              <p className="mt-1">Minimum 8 characters. Users can update profile details later.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function NewUserPage() {
  return (
    <ProtectedRoute requiredPermission="console:get_all_users">
      <NewUserContent />
    </ProtectedRoute>
  );
}
