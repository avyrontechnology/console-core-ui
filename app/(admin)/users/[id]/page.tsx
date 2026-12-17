"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  Save,
  Shield,
  Trash2,
} from "lucide-react";

import ProtectedRoute from "@/components/ProtectedRoute";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useDeleteUser, useRoles, useUpdateUser, useUser } from "@/features/users/hooks";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || "U").toUpperCase();
}

function UserDetailSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading user details">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-7 w-28" />
      <Card>
        <CardContent className="flex items-center gap-4 pt-2">
          <Skeleton className="size-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-60" />
          </div>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-4 pt-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </CardContent>
        </Card>
        <Card className="lg:col-span-1">
          <CardContent className="space-y-3 pt-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-5/6" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function UserDetailContent({ id }: { id: string }) {
  const router = useRouter();
  const { data: user, isLoading, error } = useUser(id);
  const rolesState = useRoles();
  const roles = useMemo(() => rolesState?.data ?? [], [rolesState]);
  const { update, isSaving, error: saveError } = useUpdateUser();
  const { remove, isSaving: isDeleting } = useDeleteUser();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const [designation, setDesignation] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState<string | null>(null);
  const [roleId, setRoleId] = useState<string | null>(null);
  const [isActive, setIsActive] = useState<boolean | null>(null);
  const [showPasswordField, setShowPasswordField] = useState(false);
  const [password, setPassword] = useState("");

  if (isLoading) return <UserDetailSkeleton />;

  if (error || !user) {
    return (
      <div className="max-w-lg space-y-4">
        <Button type="button" variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/users">
            <ArrowLeft className="size-3.5" />
            Back to Users
          </Link>
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load user</AlertTitle>
          <AlertDescription>{error ?? "User not found"}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const effectiveActive = isActive ?? Boolean(user.is_active);
  const effectiveRoleId = roleId ?? user.role_id ?? "";
  const matchedRole = roles.find((r) => r.id === (user.role_id ?? ""));

  const save = async () => {
    await update(user.id, {
      ...(name !== null ? { name } : {}),
      ...(designation !== null ? { designation } : {}),
      ...(phoneNumber !== null ? { phone_number: phoneNumber } : {}),
      ...(roleId !== null ? { role_id: roleId } : {}),
      ...(isActive !== null ? { is_active: isActive } : {}),
      ...(showPasswordField && password ? { password } : {}),
    });
    router.push("/users");
  };

  const destroy = async () => {
    await remove(user.id);
    router.push("/users");
  };

  return (
    <div className="space-y-6">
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
            Users
          </Link>
        </Button>
      </div>

      {/* Hero Summary Card */}
      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar size="lg" className="shrink-0">
              <AvatarFallback className="border border-brand-200/80 bg-brand-50 text-sm font-semibold text-brand-700">
                {getInitials(user.name ?? user.email ?? "")}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900">
                  {user.name ?? "—"}
                </h1>
                {user.is_suspended ? (
                  <Badge tone="critical">Suspended</Badge>
                ) : (
                  <Badge tone={user.is_active ? "positive" : "neutral"}>
                    {user.is_active ? "Active" : "Inactive"}
                  </Badge>
                )}
                {matchedRole && <Badge tone="brand">{matchedRole.name}</Badge>}
                {user.is_admin && (
                  <Badge tone="brand">
                    <Shield className="size-2.5" />
                    Admin
                  </Badge>
                )}
                {user.is_staff && <Badge tone="info">Staff</Badge>}
              </div>
              <p className="truncate text-xs text-slate-500">
                {user.designation?.trim()
                  ? `${user.designation} · ${user.email ?? "—"}`
                  : (user.email ?? "—")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="destructive"
              size="lg"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Editable Profile Card */}
        <Card className="lg:col-span-2">
          <CardHeader className="border-b border-stone-200/70">
            <CardTitle className="text-base font-semibold text-slate-900">
              Profile &amp; Access
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Update user profile details, role assignment, and account activation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-2">
            {saveError && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>{saveError}</AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="name" className="text-xs font-medium text-slate-700">
                  Name
                </FieldLabel>
                <Input
                  id="name"
                  name="name"
                  defaultValue={user.name ?? ""}
                  disabled={isSaving}
                  onChange={(event) => setName(event.target.value)}
                  className="h-9 border-stone-200 bg-stone-50/60 px-3 text-xs focus:border-brand-500 focus:bg-white"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="designation" className="text-xs font-medium text-slate-700">
                  Designation
                </FieldLabel>
                <Input
                  id="designation"
                  name="designation"
                  defaultValue={user.designation ?? ""}
                  disabled={isSaving}
                  placeholder="Optional title"
                  onChange={(event) => setDesignation(event.target.value)}
                  className="h-9 border-stone-200 bg-stone-50/60 px-3 text-xs focus:border-brand-500 focus:bg-white"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="phone_number" className="text-xs font-medium text-slate-700">
                  Phone number
                </FieldLabel>
                <Input
                  id="phone_number"
                  name="phone_number"
                  defaultValue={user.phone_number ?? ""}
                  disabled={isSaving}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                  className="h-9 border-stone-200 bg-stone-50/60 px-3 text-xs focus:border-brand-500 focus:bg-white"
                />
              </Field>

              {roles.length > 0 && (
                <Field>
                  <FieldLabel htmlFor="role_id" className="text-xs font-medium text-slate-700">
                    Role
                  </FieldLabel>
                  <NativeSelect
                    id="role_id"
                    value={effectiveRoleId}
                    disabled={isSaving}
                    onChange={(event) => setRoleId(event.target.value)}
                    className="w-full [&_[data-slot=native-select]]:h-9 [&_[data-slot=native-select]]:border-stone-200 [&_[data-slot=native-select]]:bg-stone-50/60 [&_[data-slot=native-select]]:px-3 [&_[data-slot=native-select]]:text-xs [&_[data-slot=native-select]]:focus:border-brand-500 [&_[data-slot=native-select]]:focus:bg-white"
                  >
                    <NativeSelectOption value="">Select a role</NativeSelectOption>
                    {roles.map((role) => (
                      <NativeSelectOption key={role.id} value={role.id}>
                        {role.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
              )}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-stone-50/60 px-4 py-3">
              <div>
                <p className="text-xs font-medium text-slate-900">Account active</p>
                <p className="text-[11px] text-slate-500">
                  Allow this user to authenticate and access assigned console resources.
                </p>
              </div>
              <Switch
                aria-label="Account active"
                checked={effectiveActive}
                disabled={isSaving}
                onCheckedChange={(checked) => setIsActive(checked)}
              />
            </div>

            <div className="rounded-xl border border-stone-200/80 bg-stone-50/60 px-4 py-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-900">Password</p>
                  <p className="text-[11px] text-slate-500">
                    Passwords are never stored or shown in plain text — you can only set a new one.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSaving}
                  onClick={() => {
                    setShowPasswordField((v) => !v);
                    setPassword("");
                  }}
                >
                  <KeyRound className="size-3.5" />
                  {showPasswordField ? "Cancel" : "Change password"}
                </Button>
              </div>
              {showPasswordField && (
                <Input
                  id="new_password"
                  name="new_password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="New password"
                  value={password}
                  disabled={isSaving}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-3 h-9 border-stone-200 bg-white px-3 text-xs focus:border-brand-500"
                />
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-stone-200/70 pt-4">
              <Button type="button" variant="outline" size="lg" asChild>
                <Link href="/users">Cancel</Link>
              </Button>
              <Button
                type="button"
                size="lg"
                onClick={() => void save()}
                disabled={isSaving}
                className="bg-brand-600 text-white shadow-sm hover:bg-brand-700"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="size-3.5" />
                    Save
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Metadata Card */}
        <Card className="h-fit lg:col-span-1">
          <CardHeader className="border-b border-stone-200/70">
            <CardTitle className="text-base font-semibold text-slate-900">
              Account Metadata
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Read-only identifiers and directory attributes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-2 text-xs">
            <dl className="space-y-3">
              <div>
                <dt className="text-[11px] font-medium text-slate-500">Email</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-slate-800">
                  <Mail className="size-3.5 text-slate-400" />
                  <span className="truncate">{user.email ?? "—"}</span>
                </dd>
              </div>
              <Separator />
              <div>
                <dt className="text-[11px] font-medium text-slate-500">Phone</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-mono text-slate-800">
                  <Phone className="size-3.5 text-slate-400" />
                  <span>{user.phone_number || "—"}</span>
                </dd>
              </div>
              {user.alternate_phone_number && (
                <>
                  <Separator />
                  <div>
                    <dt className="text-[11px] font-medium text-slate-500">Alternate phone</dt>
                    <dd className="mt-0.5 font-mono text-slate-800">
                      {user.alternate_phone_number}
                    </dd>
                  </div>
                </>
              )}
              <Separator />
              <div>
                <dt className="text-[11px] font-medium text-slate-500">User ID</dt>
                <dd className="mt-0.5 break-all font-mono text-[11px] text-slate-600">{user.id}</dd>
              </div>
              <Separator />
              <div>
                <dt className="text-[11px] font-medium text-slate-500">Partner ID</dt>
                <dd className="mt-0.5 break-all font-mono text-[11px] text-slate-600">
                  {user.partner_id ?? "—"}
                </dd>
              </div>
              {user.current_status && (
                <>
                  <Separator />
                  <div>
                    <dt className="text-[11px] font-medium text-slate-500">Current status</dt>
                    <dd className="mt-0.5 text-slate-800">{user.current_status}</dd>
                  </div>
                </>
              )}
            </dl>
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user</AlertDialogTitle>
            <AlertDialogDescription>
              Delete {user.name ?? "this user"} ({user.email ?? "—"})? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={() => void destroy()}
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function UserDetailPage() {
  const params = useParams<{ id: string }>();
  return (
    <ProtectedRoute requiredPermission="console:get_user_by_user_id">
      <UserDetailContent id={params.id} />
    </ProtectedRoute>
  );
}
