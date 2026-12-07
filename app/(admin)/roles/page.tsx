"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  Lock,
  PauseCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RoleTable } from "@/features/rbac/components/RoleTable";
import { useDeleteRole, useRoles } from "@/features/rbac/hooks";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/rbac";

type StatusFilter = "all" | "active" | "inactive";
type ScopeFilter = "all" | "internal" | "standard";

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const PAGE_SIZE_OPTIONS = [10, 20, 50];

function sortByHierarchy(a: Role, b: Role): number {
  const rankA = a.hierarchy ?? Number.POSITIVE_INFINITY;
  const rankB = b.hierarchy ?? Number.POSITIVE_INFINITY;
  if (rankA !== rankB) return rankA - rankB;
  return (a.name ?? "").localeCompare(b.name ?? "");
}

function RolesContent() {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>("all");
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data: rolesData, isLoading, error, refresh } = useRoles();
  const roles = useMemo(() => rolesData ?? [], [rolesData]);
  const deleteState = useDeleteRole();

  const sortedAndFilteredRoles = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...roles].sort(sortByHierarchy).filter((role) => {
      if (statusFilter === "active" && !role.is_active) return false;
      if (statusFilter === "inactive" && role.is_active) return false;
      if (scopeFilter === "internal" && !role.is_internal) return false;
      if (scopeFilter === "standard" && role.is_internal) return false;

      if (!query) return true;
      return [role.name ?? "", role.slug ?? "", role.description ?? ""].some((field) =>
        String(field).toLowerCase().includes(query),
      );
    });
  }, [roles, search, statusFilter, scopeFilter]);

  const activeCount = roles.filter((r) => Boolean(r.is_active)).length;
  const internalCount = roles.filter((r) => Boolean(r.is_internal)).length;
  const inactiveCount = roles.filter((r) => !r.is_active).length;

  const totalFiltered = sortedAndFilteredRoles.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pagedRoles = sortedAndFilteredRoles.slice(safePage * pageSize, (safePage + 1) * pageSize);
  const hasPrev = safePage > 0;
  const hasNext = (safePage + 1) * pageSize < totalFiltered;
  const rangeStart = totalFiltered === 0 ? 0 : safePage * pageSize + 1;
  const rangeEnd = Math.min(totalFiltered, (safePage + 1) * pageSize);
  const hasActiveFilter = Boolean(search.trim() || statusFilter !== "all" || scopeFilter !== "all");

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setScopeFilter("all");
    setPage(0);
  };

  const handleConfirmDelete = async () => {
    if (!roleToDelete) return;
    setActionError(null);
    try {
      await deleteState.remove(roleToDelete.id);
      setRoleToDelete(null);
      await refresh?.();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to delete role");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-800">
            {roles.length} {roles.length === 1 ? "role" : "roles"} in this workspace
          </p>
          <p className="text-xs text-slate-500">
            Manage role hierarchy, access scope, and default permission templates.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => void refresh?.()}
            disabled={isLoading}
          >
            <RefreshCw className={cn("size-3.5", isLoading && "animate-spin")} />
            Refresh
          </Button>
          <Button type="button" variant="outline" size="lg" asChild>
            <Link href="/roles/matrix">
              <Grid2x2 className="size-3.5" />
              Permission matrix
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            className="bg-brand-600 text-white shadow-sm hover:bg-brand-700"
          >
            <Link href="/roles/new">
              <Plus className="size-3.5" />
              New role
            </Link>
          </Button>
        </div>
      </div>

      {/* Compact KPI Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Total Roles</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-slate-900">
                {roles.length}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-200/70">
              <ShieldCheck className="size-4" />
            </span>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Active</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-slate-900">
                {activeCount}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70">
              <CheckCircle2 className="size-4" />
            </span>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Internal</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-slate-900">
                {internalCount}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/70">
              <Lock className="size-4" />
            </span>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Inactive</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-slate-900">
                {inactiveCount}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/70">
              <PauseCircle className="size-4" />
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Unified Directory Table Card */}
      <Card className="gap-0 py-0">
        <CardHeader className="flex flex-col gap-3 border-b border-stone-200/70 px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Search roles"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              placeholder="Search name, slug, or description…"
              className="h-8 border-stone-200 bg-stone-50/70 pr-8 pl-8 text-xs focus:border-brand-500 focus:bg-white"
            />
            {search && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Clear search"
                onClick={() => {
                  setSearch("");
                  setPage(0);
                }}
                className="absolute top-1/2 right-1.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="size-3" />
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter by status"
              className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-stone-200/80 bg-stone-100/70 p-0.5"
            >
              {STATUS_FILTERS.map((item) => {
                const active = statusFilter === item.value;
                return (
                  <Button
                    key={item.value}
                    type="button"
                    size="sm"
                    variant={active ? "secondary" : "ghost"}
                    aria-pressed={active}
                    onClick={() => {
                      setStatusFilter(item.value);
                      setPage(0);
                    }}
                    className={cn(
                      "h-7 rounded-md px-2.5 text-xs",
                      active
                        ? "bg-white font-semibold text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900",
                    )}
                  >
                    {item.label}
                  </Button>
                );
              })}
            </div>

            <NativeSelect
              aria-label="Filter by scope"
              value={scopeFilter}
              onChange={(event) => {
                setScopeFilter(event.target.value as ScopeFilter);
                setPage(0);
              }}
              className="[&_[data-slot=native-select]]:h-8 [&_[data-slot=native-select]]:border-stone-200 [&_[data-slot=native-select]]:bg-stone-50/70 [&_[data-slot=native-select]]:text-xs"
            >
              <NativeSelectOption value="all">All scopes</NativeSelectOption>
              <NativeSelectOption value="internal">Internal only</NativeSelectOption>
              <NativeSelectOption value="standard">Standard only</NativeSelectOption>
            </NativeSelect>
          </div>
        </CardHeader>

        {actionError && (
          <div className="px-4 pt-3 sm:px-5">
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{actionError}</AlertDescription>
            </Alert>
          </div>
        )}

        {isLoading && <span className="sr-only">Loading roles…</span>}

        {error ? (
          <div className="flex h-[340px] items-center justify-center p-6 sm:h-[400px] lg:h-[calc(100vh-24rem)] lg:min-h-[360px] lg:max-h-[540px]">
            <Alert variant="destructive" className="max-w-md">
              <AlertCircle className="size-4" />
              <AlertTitle>Unable to load roles</AlertTitle>
              <AlertDescription className="mt-1 flex flex-col gap-3">
                <span>{error}</span>
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void refresh?.()}
                  >
                    Try again
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          </div>
        ) : (
          <RoleTable
            roles={pagedRoles}
            isLoading={isLoading}
            embedded
            heightClassName="h-[340px] sm:h-[400px] lg:h-[calc(100vh-24rem)] lg:min-h-[360px] lg:max-h-[540px]"
            onSelect={(role) => router.push(`/roles/${role.id}`)}
            onDelete={(role) => setRoleToDelete(role)}
            emptyText={hasActiveFilter ? "No matching roles" : "No roles found"}
            emptyDescription={
              hasActiveFilter
                ? "No roles match your current search, status, or scope filter."
                : "Create your first access role to structure team permissions."
            }
            emptyAction={
              hasActiveFilter ? (
                <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button asChild size="sm" className="bg-brand-600 text-white hover:bg-brand-700">
                  <Link href="/roles/new">
                    <Plus className="size-3.5" />
                    New role
                  </Link>
                </Button>
              )
            }
          />
        )}

        <CardFooter className="flex flex-col gap-3 border-t border-stone-200/70 bg-stone-50/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>
              {totalFiltered === 0
                ? "0 roles"
                : `Showing ${rangeStart}–${rangeEnd} of ${totalFiltered} ${totalFiltered === 1 ? "role" : "roles"}`}
            </span>
            {hasActiveFilter && !error && (
              <Badge tone="brand" className="font-normal">
                {totalFiltered} matched
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">Rows</span>
              <NativeSelect
                aria-label="Rows per page"
                value={String(pageSize)}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(0);
                }}
                className="[&_[data-slot=native-select]]:h-7 [&_[data-slot=native-select]]:border-stone-200 [&_[data-slot=native-select]]:bg-white [&_[data-slot=native-select]]:text-xs"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <NativeSelectOption key={size} value={String(size)}>
                    {size}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>

            <span className="text-xs font-medium text-slate-600">
              Page {safePage + 1} of {totalPages}
            </span>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!hasPrev || isLoading}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft className="size-3.5" />
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!hasNext || isLoading}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        </CardFooter>
      </Card>

      <AlertDialog
        open={Boolean(roleToDelete)}
        onOpenChange={(open) => {
          if (!open) setRoleToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete role</AlertDialogTitle>
            <AlertDialogDescription>
              {roleToDelete
                ? `Delete ${roleToDelete.name} (${roleToDelete.slug})? This action cannot be undone.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteState.isSaving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteState.isSaving}
              onClick={() => void handleConfirmDelete()}
            >
              {deleteState.isSaving ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function RolesPage() {
  return (
    <ProtectedRoute requiredPermission="console:get_roles">
      <RolesContent />
    </ProtectedRoute>
  );
}
