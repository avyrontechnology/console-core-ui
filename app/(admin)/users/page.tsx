"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  UserX,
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
import { PartnerUserTable, UserTable } from "@/features/users/components/UserTable";
import { usePartners } from "@/features/partners/hooks";
import {
  useDeleteUser,
  usePartnerUsers,
  useRoles,
  useUpdateUser,
  useUsers,
} from "@/features/users/hooks";
import { cn } from "@/lib/utils";
import type { Role, User } from "@/types/user";

type StatusFilter = "all" | "active" | "inactive" | "suspended";

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "suspended", label: "Suspended" },
];

const PAGE_SIZE_OPTIONS = [10, 20, 50];

function UsersContent() {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [roleFilter, setRoleFilter] = useState("");
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { users, totalCount, isLoading, error, refresh } = useUsers({
    offset: page * pageSize + 1, // backend offset is 1-based
    limit: pageSize,
  });

  const rolesState = useRoles();
  const roles = useMemo(() => rolesState.data ?? [], [rolesState.data]);
  const deleteState = useDeleteUser();
  const updateState = useUpdateUser();

  const rolesById = useMemo(() => {
    const map: Record<string, Role> = {};
    for (const role of roles) {
      map[role.id] = role;
    }
    return map;
  }, [roles]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      if (statusFilter === "active" && (!user.is_active || user.is_suspended)) return false;
      if (statusFilter === "inactive" && (user.is_active || user.is_suspended)) return false;
      if (statusFilter === "suspended" && !user.is_suspended) return false;
      if (roleFilter && user.role_id !== roleFilter) return false;

      if (!query) return true;
      const roleName = user.role_id ? (rolesById[user.role_id]?.name ?? "") : "";
      return [
        user.name ?? "",
        user.email ?? "",
        user.phone_number ?? "",
        user.designation ?? "",
        roleName,
      ].some((field) => String(field).toLowerCase().includes(query));
    });
  }, [users, search, statusFilter, roleFilter, rolesById]);

  const activeOnPage = users.filter((u) => u.is_active && !u.is_suspended).length;
  const privilegedOnPage = users.filter((u) => u.is_admin || u.is_staff).length;
  const inactiveOrSuspendedOnPage = users.filter((u) => !u.is_active || u.is_suspended).length;

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const hasPrev = page > 0;
  const hasNext = (page + 1) * pageSize < totalCount;
  const rangeStart = totalCount === 0 ? 0 : page * pageSize + 1;
  const rangeEnd = Math.min(totalCount, page * pageSize + users.length);
  const hasActiveFilter = Boolean(search.trim() || statusFilter !== "all" || roleFilter);

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setRoleFilter("");
  };

  const handleToggleStatus = async (user: User) => {
    setActionError(null);
    try {
      await updateState.update(user.id, { is_active: !user.is_active });
      await refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update user status");
    }
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setActionError(null);
    try {
      await deleteState.remove(userToDelete.id);
      setUserToDelete(null);
      await refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to delete user");
    }
  };

  // useUsers()/GET /users only returns the viewer's own hierarchy (descendants
  // by parent_id), never every user a partner has — a user created from the
  // New user form has no parent_id, so it's invisible above regardless of
  // partner. Picking a partner here calls the partner-scoped GET
  // /get_users_by_partner instead, which actually shows that partner's users.
  const { partners } = usePartners();
  const [partnerId, setPartnerId] = useState<string>("");
  useEffect(() => {
    if (!partnerId && partners.length > 0) setPartnerId(partners[0].id);
  }, [partners, partnerId]);
  const {
    users: partnerUsers,
    isLoading: isLoadingPartnerUsers,
    error: partnerUsersError,
  } = usePartnerUsers(partnerId || null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-800">
            {totalCount} {totalCount === 1 ? "user" : "users"} in this workspace
          </p>
          <p className="text-xs text-slate-500">
            Manage workspace members, roles, contact details, and account access.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => void refresh()}
            disabled={isLoading}
          >
            <RefreshCw className={cn("size-3.5", isLoading && "animate-spin")} />
            Refresh
          </Button>
          <Button
            asChild
            size="lg"
            className="bg-brand-600 text-white shadow-sm hover:bg-brand-700"
          >
            <Link href="/users/new">
              <UserPlus className="size-3.5" />
              New user
            </Link>
          </Button>
        </div>
      </div>

      {/* Compact KPI Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Total Users</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">{totalCount}</p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-200/70">
              <Users className="size-4" />
            </span>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Active (Page)</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                {activeOnPage}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70">
              <UserCheck className="size-4" />
            </span>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Admin / Staff</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                {privilegedOnPage}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70">
              <ShieldCheck className="size-4" />
            </span>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Inactive / Suspended</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                {inactiveOrSuspendedOnPage}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/70">
              <UserX className="size-4" />
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Browse by partner: GET /users above is hierarchy-scoped to the
          viewer, so it won't show every user a partner actually has. */}
      <Card className="py-4">
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="partner-filter" className="text-xs font-medium text-slate-600">
              Browse by partner
            </label>
            <NativeSelect
              id="partner-filter"
              aria-label="Select a partner"
              value={partnerId}
              onChange={(event) => setPartnerId(event.target.value)}
              className="[&_[data-slot=native-select]]:h-8 [&_[data-slot=native-select]]:border-stone-200 [&_[data-slot=native-select]]:bg-stone-50/70 [&_[data-slot=native-select]]:text-xs"
            >
              {partners.map((partner) => (
                <NativeSelectOption key={partner.id} value={partner.id}>
                  {partner.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          {isLoadingPartnerUsers && <p className="text-xs text-slate-500">Loading…</p>}
          {partnerUsersError && <p className="text-xs text-critical">{partnerUsersError}</p>}
          {!isLoadingPartnerUsers && !partnerUsersError && partnerId && (
            <PartnerUserTable
              users={partnerUsers}
              onSelect={(user) => router.push(`/users/${user.id}`)}
            />
          )}
        </CardContent>
      </Card>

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
              aria-label="Search users"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email, phone, or role…"
              className="h-8 border-stone-200 bg-stone-50/70 pr-8 pl-8 text-xs focus:border-brand-500 focus:bg-white"
            />
            {search && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Clear search"
                onClick={() => setSearch("")}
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
                    onClick={() => setStatusFilter(item.value)}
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

            {roles.length > 0 && (
              <NativeSelect
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
                className="[&_[data-slot=native-select]]:h-8 [&_[data-slot=native-select]]:border-stone-200 [&_[data-slot=native-select]]:bg-stone-50/70 [&_[data-slot=native-select]]:text-xs"
              >
                <NativeSelectOption value="">All roles</NativeSelectOption>
                {roles.map((role) => (
                  <NativeSelectOption key={role.id} value={role.id}>
                    {role.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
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

        {isLoading && <span className="sr-only">Loading users…</span>}

        {error ? (
          <div className="flex h-[340px] items-center justify-center p-6 sm:h-[400px] lg:h-[calc(100vh-24rem)] lg:min-h-[360px] lg:max-h-[540px]">
            <Alert variant="destructive" className="max-w-md">
              <AlertCircle className="size-4" />
              <AlertTitle>Unable to load users</AlertTitle>
              <AlertDescription className="mt-1 flex flex-col gap-3">
                <span>{error}</span>
                <div>
                  <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>
                    Try again
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          </div>
        ) : (
          <UserTable
            users={filteredUsers}
            rolesById={rolesById}
            isLoading={isLoading}
            embedded
            heightClassName="h-[340px] sm:h-[400px] lg:h-[calc(100vh-24rem)] lg:min-h-[360px] lg:max-h-[540px]"
            onSelect={(user) => router.push(`/users/${user.id}`)}
            onToggleStatus={(user) => void handleToggleStatus(user)}
            onDelete={(user) => setUserToDelete(user)}
            emptyText={hasActiveFilter ? "No matching users" : "No users found"}
            emptyDescription={
              hasActiveFilter
                ? "No users on this page match your current search or filter criteria."
                : "Create your first workspace user to grant console access."
            }
            emptyAction={
              hasActiveFilter ? (
                <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button asChild size="sm" className="bg-brand-600 text-white hover:bg-brand-700">
                  <Link href="/users/new">
                    <UserPlus className="size-3.5" />
                    New user
                  </Link>
                </Button>
              )
            }
          />
        )}

        <CardFooter className="flex flex-col gap-3 border-t border-stone-200/70 bg-stone-50/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>
              {totalCount === 0
                ? "0 users"
                : `Showing ${rangeStart}–${rangeEnd} of ${totalCount} ${totalCount === 1 ? "user" : "users"}`}
            </span>
            {hasActiveFilter && !error && (
              <Badge tone="brand" className="font-normal">
                {filteredUsers.length} matched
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
              Page {page + 1} of {totalPages}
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
        open={Boolean(userToDelete)}
        onOpenChange={(open) => {
          if (!open) setUserToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user</AlertDialogTitle>
            <AlertDialogDescription>
              {userToDelete
                ? `Delete ${userToDelete.name ?? "this user"} (${userToDelete.email ?? "—"})? This action cannot be undone.`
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

export default function UsersPage() {
  return (
    <ProtectedRoute requiredPermission="console:get_all_users">
      <UsersContent />
    </ProtectedRoute>
  );
}
