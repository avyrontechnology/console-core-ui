"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Info,
  Loader2,
  RotateCcw,
  Save,
  Search,
  Shield,
  Trash2,
  X,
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
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { PermissionMatrix } from "@/features/rbac/components/PermissionMatrix";
import { RoleForm } from "@/features/rbac/components/RoleForm";
import {
  useDeleteRole,
  usePermissionMatrix,
  useRole,
  useSetRoleActionPermissions,
  useUpdateRole,
} from "@/features/rbac/hooks";
import { cn } from "@/lib/utils";
import type { MatrixPermission, PermissionMatrix as PermissionMatrixType } from "@/types/rbac";

function getRoleInitials(name?: string | null, slug?: string | null): string {
  const source = (name ?? slug ?? "").trim();
  const parts = source.split(/[\s_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return "R";
}

function RoleDetailSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading role details">
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-7 w-28" />
      <Card>
        <CardContent className="flex items-center gap-4 pt-2">
          <Skeleton className="size-10 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-64" />
          </div>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardContent className="space-y-4 pt-2">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3 pt-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        </div>
        <Card className="h-fit lg:col-span-1">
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

function RoleDetailContent({ id }: { id: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const { data: role, isLoading, error, refresh } = useRole(id);
  const {
    data: matrixResponse,
    isLoading: isMatrixLoading,
    error: matrixError,
    refresh: refreshMatrix,
  } = usePermissionMatrix();
  const { update, isSaving: isUpdating, error: updateError } = useUpdateRole();
  const { remove, isSaving: isDeleting, error: deleteError } = useDeleteRole();
  const { save, isSaving: isSavingPerms, error: saveError } = useSetRoleActionPermissions();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [roleSaved, setRoleSaved] = useState(false);
  const [permsSaved, setPermsSaved] = useState(false);
  const [copiedField, setCopiedField] = useState<"id" | "slug" | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [grants, setGrants] = useState<Record<string, boolean>>({});

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);
  const [permSearch, setPermSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const rawRoleCategories = useMemo<Record<string, Record<string, MatrixPermission>>>(() => {
    const map = matrixResponse?.default_role_permission;
    if (!map || !role) return {};
    if (map[role.name]) return map[role.name];
    const matchedKey = Object.keys(map).find(
      (key) => key.toLowerCase() === role.name.toLowerCase(),
    );
    return matchedKey ? map[matchedKey] : {};
  }, [matrixResponse, role]);

  const categoryNames = useMemo(() => Object.keys(rawRoleCategories), [rawRoleCategories]);

  const defaultBySlug = useMemo(() => {
    const map: Record<string, MatrixPermission> = {};
    for (const perms of Object.values(rawRoleCategories)) {
      for (const [slug, perm] of Object.entries(perms)) {
        map[slug] = perm;
      }
    }
    return map;
  }, [rawRoleCategories]);

  const filteredRoleMatrix = useMemo<PermissionMatrixType>(() => {
    if (!role) return {};
    const query = permSearch.trim().toLowerCase();
    const filteredCategories: Record<string, Record<string, MatrixPermission>> = {};

    for (const [category, perms] of Object.entries(rawRoleCategories)) {
      if (categoryFilter && category !== categoryFilter) continue;
      const matchingPerms: Record<string, MatrixPermission> = {};
      for (const [slug, perm] of Object.entries(perms)) {
        if (
          !query ||
          slug.toLowerCase().includes(query) ||
          category.toLowerCase().includes(query) ||
          (perm.display_text ?? "").toLowerCase().includes(query) ||
          (perm.description ?? "").toLowerCase().includes(query)
        ) {
          matchingPerms[slug] = perm;
        }
      }
      if (Object.keys(matchingPerms).length > 0) {
        filteredCategories[category] = matchingPerms;
      }
    }

    return { [role.name]: filteredCategories };
  }, [role, rawRoleCategories, permSearch, categoryFilter]);

  const permissionStats = useMemo(() => {
    const categories = Object.entries(rawRoleCategories).map(([category, perms]) => {
      const entries = Object.entries(perms);
      const granted = entries.filter(([slug, perm]) => grants[slug] ?? perm.is_default).length;
      return { category, granted, total: entries.length };
    });
    const total = categories.reduce((sum, item) => sum + item.total, 0);
    const granted = categories.reduce((sum, item) => sum + item.granted, 0);
    return { categories, total, granted };
  }, [rawRoleCategories, grants]);

  if (isLoading) return <RoleDetailSkeleton />;

  if (error || !role) {
    return (
      <div className="max-w-lg space-y-4">
        <Button type="button" variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/roles">
            <ArrowLeft className="size-3.5" />
            Back to Roles
          </Link>
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load role</AlertTitle>
          <AlertDescription>{error ?? "Role not found"}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const partnerId = session?.partnerInfo?.partner_id ?? "";
  const partnerName = session?.partnerInfo?.partner_name ?? "";
  const dirtyCount = Object.keys(grants).length;
  const hasPermFilter = Boolean(permSearch.trim() || categoryFilter);

  const handleTogglePermission = (slug: string, granted: boolean) => {
    setPermsSaved(false);
    setGrants((prev) => {
      const defaultVal = defaultBySlug[slug]?.is_default;
      if (defaultVal !== undefined && granted === defaultVal) {
        const next = { ...prev };
        delete next[slug];
        return next;
      }
      return { ...prev, [slug]: granted };
    });
  };

  const handleBulkToggle = (updates: Record<string, boolean>) => {
    setPermsSaved(false);
    setGrants((prev) => {
      const next = { ...prev };
      for (const [slug, granted] of Object.entries(updates)) {
        const defaultVal = defaultBySlug[slug]?.is_default;
        if (defaultVal !== undefined && granted === defaultVal) {
          delete next[slug];
        } else {
          next[slug] = granted;
        }
      }
      return next;
    });
  };

  const savePermissions = async () => {
    if (!partnerId || dirtyCount === 0) return;
    setPermsSaved(false);
    try {
      await save(id, partnerId, grants);
      setGrants({});
      setPermsSaved(true);
      await refreshMatrix?.();
    } catch {
      // Hook error state surfaces via saveError Alert.
    }
  };

  const destroy = async () => {
    try {
      await remove(role.id);
      router.push("/roles");
    } catch {
      // Hook error state surfaces via deleteError Alert.
    }
  };

  const copyText = (field: "id" | "slug", value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedField(field);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedField(null), 1500);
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
          <Link href="/roles">
            <ArrowLeft className="size-3.5" />
            Roles
          </Link>
        </Button>
      </div>

      {/* Hero Summary Card */}
      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar size="lg" className="shrink-0">
              <AvatarFallback className="border border-brand-200/80 bg-brand-50 text-sm font-semibold text-brand-700">
                {getRoleInitials(role.name, role.slug)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900">
                  {role.name}
                </h1>
                <Badge tone={role.is_active ? "positive" : "neutral"}>
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      role.is_active ? "bg-emerald-500" : "bg-stone-400",
                    )}
                    aria-hidden="true"
                  />
                  {role.is_active ? "Active" : "Inactive"}
                </Badge>
                {role.is_internal === true && (
                  <Badge tone="info">
                    <Shield className="size-2.5" />
                    Internal
                  </Badge>
                )}
                {role.is_internal === false && <Badge tone="neutral">Standard</Badge>}
                {role.hierarchy != null && (
                  <Badge tone="brand" className="font-mono tabular-nums">
                    Hierarchy {role.hierarchy}
                  </Badge>
                )}
              </div>
              <p className="truncate text-xs text-slate-500">
                <span className="font-mono text-slate-600">{role.slug}</span>
                {role.description?.trim() ? ` · ${role.description.trim()}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="lg" asChild>
              <Link href="/roles/matrix">
                Global matrix
                <ArrowUpRight className="size-3.5" />
              </Link>
            </Button>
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

      {deleteError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{deleteError}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Editable Role Definition Card */}
          <Card>
            <CardHeader className="border-b border-stone-200/70">
              <CardTitle className="text-base font-semibold text-slate-900">Role Details</CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Update display name, identifier slug, seniority hierarchy, and description.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <RoleForm
                mode="edit"
                initialRole={role}
                isSaving={isUpdating}
                serverError={updateError}
                successMessage={roleSaved ? "Role details saved." : null}
                submitLabel="Save changes"
                cancelHref="/roles"
                onSubmit={async (values) => {
                  setRoleSaved(false);
                  try {
                    await update(role.id, values);
                    setRoleSaved(true);
                    await refresh?.();
                  } catch {
                    // Hook error state surfaces via updateError Alert.
                  }
                }}
              />
            </CardContent>
          </Card>

          {/* Action Permissions Card */}
          <Card>
            <CardHeader className="flex flex-col gap-3 border-b border-stone-200/70 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base font-semibold text-slate-900">
                    Permissions
                  </CardTitle>
                  {dirtyCount > 0 && (
                    <Badge tone="caution" className="tabular-nums">
                      {dirtyCount} unsaved {dirtyCount === 1 ? "change" : "changes"}
                    </Badge>
                  )}
                </div>
                <CardDescription className="mt-1 text-xs text-slate-500">
                  Configure default partner-scoped action permissions for {role.name}.
                </CardDescription>
              </div>
              {dirtyCount > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSavingPerms}
                  onClick={() => {
                    setGrants({});
                    setPermsSaved(false);
                  }}
                >
                  <RotateCcw className="size-3.5" />
                  Reset
                </Button>
              )}
            </CardHeader>

            <CardContent className="space-y-4 pt-2">
              {!partnerId && (
                <Alert className="border-amber-200 bg-amber-50/70 text-amber-900">
                  <Info className="size-4 text-amber-600" />
                  <AlertDescription className="text-xs text-amber-800">
                    Partner context missing — toggles are disabled.
                  </AlertDescription>
                </Alert>
              )}

              {permsSaved && (
                <Alert className="border-emerald-200 bg-emerald-50/80 text-emerald-900">
                  <CheckCircle2 className="size-4 text-emerald-600" />
                  <AlertDescription className="text-xs font-medium text-emerald-800">
                    Permissions updated.
                  </AlertDescription>
                </Alert>
              )}

              {saveError && (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" />
                  <AlertDescription>{saveError}</AlertDescription>
                </Alert>
              )}

              {categoryNames.length > 0 && (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative w-full sm:max-w-xs">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <Input
                      type="search"
                      aria-label="Filter permissions"
                      value={permSearch}
                      onChange={(event) => setPermSearch(event.target.value)}
                      placeholder="Filter slug or label…"
                      className="h-8 border-stone-200 bg-stone-50/70 pr-8 pl-8 text-xs focus:border-brand-500 focus:bg-white"
                    />
                    {permSearch && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Clear permission search"
                        onClick={() => setPermSearch("")}
                        className="absolute top-1/2 right-1.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        <X className="size-3" />
                      </Button>
                    )}
                  </div>

                  <NativeSelect
                    aria-label="Filter by category"
                    value={categoryFilter}
                    onChange={(event) => setCategoryFilter(event.target.value)}
                    className="[&_[data-slot=native-select]]:h-8 [&_[data-slot=native-select]]:border-stone-200 [&_[data-slot=native-select]]:bg-stone-50/70 [&_[data-slot=native-select]]:text-xs"
                  >
                    <NativeSelectOption value="">All categories</NativeSelectOption>
                    {categoryNames.map((cat) => (
                      <NativeSelectOption key={cat} value={cat}>
                        {cat}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </div>
              )}

              {isMatrixLoading && (
                <div
                  className="space-y-3"
                  role="status"
                  aria-busy="true"
                  aria-label="Loading permissions"
                >
                  <span className="sr-only">Loading…</span>
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              )}

              {matrixError && (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" />
                  <AlertDescription className="flex items-center justify-between gap-2">
                    <span>{matrixError}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void refreshMatrix?.()}
                    >
                      Try again
                    </Button>
                  </AlertDescription>
                </Alert>
              )}

              {!isMatrixLoading && !matrixError && (
                <PermissionMatrix
                  matrix={filteredRoleMatrix}
                  grants={grants}
                  onToggle={handleTogglePermission}
                  onBulkToggle={handleBulkToggle}
                  showRoleHeader={false}
                  disabled={!partnerId || isSavingPerms}
                  emptyTitle={
                    hasPermFilter ? "No matching permissions" : "No permissions mapped yet"
                  }
                  emptyDescription={
                    hasPermFilter
                      ? "Try clearing your permission search or category filter."
                      : `No default action permissions are registered for ${role.name} yet.`
                  }
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/70 pt-4">
                <p className="text-[11px] text-slate-500">
                  {dirtyCount > 0
                    ? `${dirtyCount} pending ${dirtyCount === 1 ? "override" : "overrides"} ready to save.`
                    : "Toggle any action permission above to stage updates."}
                </p>
                <div className="flex items-center gap-2">
                  {dirtyCount > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      disabled={isSavingPerms}
                      onClick={() => {
                        setGrants({});
                        setPermsSaved(false);
                      }}
                    >
                      Discard
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="lg"
                    onClick={() => void savePermissions()}
                    disabled={!partnerId || isSavingPerms || dirtyCount === 0}
                    className="bg-brand-600 text-white shadow-sm hover:bg-brand-700"
                  >
                    {isSavingPerms ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        Saving…
                      </>
                    ) : (
                      <>
                        <Save className="size-3.5" />
                        Save permissions
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar: Metadata & Permission Breakdown */}
        <div className="space-y-6 lg:col-span-1">
          <Card className="h-fit">
            <CardHeader className="border-b border-stone-200/70">
              <CardTitle className="text-base font-semibold text-slate-900">
                Role Metadata
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                System identifiers and partner permission scope.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-2 text-xs">
              <dl className="space-y-3">
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Role ID</dt>
                  <dd className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="break-all font-mono text-[11px] text-slate-600">
                      {role.id}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Copy Role ID"
                      onClick={() => copyText("id", role.id)}
                      className="shrink-0 text-slate-400 hover:text-slate-700"
                    >
                      {copiedField === "id" ? (
                        <Check className="size-3 text-emerald-600" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </Button>
                  </dd>
                </div>
                <Separator />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Slug</dt>
                  <dd className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="font-mono text-slate-800">{role.slug}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Copy slug"
                      onClick={() => copyText("slug", role.slug)}
                      className="shrink-0 text-slate-400 hover:text-slate-700"
                    >
                      {copiedField === "slug" ? (
                        <Check className="size-3 text-emerald-600" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </Button>
                  </dd>
                </div>
                <Separator />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Hierarchy</dt>
                  <dd className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900">
                    {role.hierarchy ?? "—"}
                  </dd>
                </div>
                <Separator />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Scope</dt>
                  <dd className="mt-0.5 text-slate-800">
                    {role.is_internal === true
                      ? "Internal"
                      : role.is_internal === false
                        ? "Standard"
                        : "—"}
                  </dd>
                </div>
                <Separator />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Partner context</dt>
                  <dd className="mt-0.5 break-all font-mono text-[11px] text-slate-600">
                    {partnerName ? `${partnerName} (${partnerId})` : partnerId || "—"}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader className="border-b border-stone-200/70">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm font-semibold text-slate-900">
                  Permission Coverage
                </CardTitle>
                <Badge tone="brand" className="tabular-nums">
                  {permissionStats.granted} / {permissionStats.total}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 pt-2 text-xs">
              {permissionStats.categories.length === 0 ? (
                <p className="text-slate-500">No categories mapped to this role yet.</p>
              ) : (
                <ul className="space-y-2">
                  {permissionStats.categories.map((item) => (
                    <li
                      key={item.category}
                      className="flex items-center justify-between gap-2 text-slate-700"
                    >
                      <span className="truncate font-medium">{item.category}</span>
                      <Badge
                        tone={item.granted > 0 ? "positive" : "neutral"}
                        className="tabular-nums"
                      >
                        {item.granted}/{item.total}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
              <Separator />
              <div className="flex flex-col gap-1">
                <Button type="button" variant="ghost" size="sm" asChild className="justify-between">
                  <Link href="/roles/matrix">
                    Permission Matrix
                    <ArrowUpRight className="size-3.5 text-slate-400" />
                  </Link>
                </Button>
                <Button type="button" variant="ghost" size="sm" asChild className="justify-between">
                  <Link href="/users">
                    Workspace Users
                    <ArrowUpRight className="size-3.5 text-slate-400" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete role</AlertDialogTitle>
            <AlertDialogDescription>
              Delete {role.name} ({role.slug})? This action cannot be undone.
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

export default function RoleDetailPage() {
  const params = useParams<{ id: string }>();
  return (
    <ProtectedRoute requiredPermission="console:get_role_by_id">
      <RoleDetailContent id={params.id} />
    </ProtectedRoute>
  );
}
