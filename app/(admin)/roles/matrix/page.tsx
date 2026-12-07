"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  FolderTree,
  KeyRound,
  Minus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";

import ProtectedRoute from "@/components/ProtectedRoute";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PermissionMatrix } from "@/features/rbac/components/PermissionMatrix";
import { usePermissionMatrix } from "@/features/rbac/hooks";
import { cn } from "@/lib/utils";
import type { MatrixPermission, PermissionMatrix as PermissionMatrixType } from "@/types/rbac";

interface MatrixGridRow {
  slug: string;
  category: string;
  displayText: string | null;
  description: string | null;
  grantsByRole: Record<string, boolean | undefined>;
}

const NO_OP_TOGGLE = () => undefined;

function MatrixLoadingState() {
  return (
    <div
      className="space-y-4 p-4 sm:p-5"
      role="status"
      aria-busy="true"
      aria-label="Loading matrix"
    >
      <span className="sr-only">Loading…</span>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

function MatrixContent() {
  const { data, isLoading, error, refresh } = usePermissionMatrix();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [activeTab, setActiveTab] = useState<"grid" | "roles">("grid");

  const rawMatrix = useMemo<PermissionMatrixType>(
    () => data?.default_role_permission ?? {},
    [data],
  );

  const roleNames = useMemo(() => Object.keys(rawMatrix), [rawMatrix]);

  const { categories, gridRows, totalDefaultGrants } = useMemo(() => {
    const categorySet = new Set<string>();
    const rowMap = new Map<string, MatrixGridRow>();
    let grantsCount = 0;

    for (const roleName of roleNames) {
      const roleCategories = rawMatrix[roleName] ?? {};
      for (const [category, perms] of Object.entries(roleCategories)) {
        categorySet.add(category);
        for (const [slug, perm] of Object.entries(perms)) {
          if (perm.is_default) grantsCount += 1;
          const rowKey = `${category}::${slug}`;
          const existing = rowMap.get(rowKey);
          if (existing) {
            existing.grantsByRole[roleName] = perm.is_default;
            if (!existing.displayText && perm.display_text) {
              existing.displayText = perm.display_text;
            }
            if (!existing.description && perm.description) {
              existing.description = perm.description;
            }
          } else {
            rowMap.set(rowKey, {
              slug,
              category,
              displayText: perm.display_text ?? null,
              description: perm.description ?? null,
              grantsByRole: { [roleName]: perm.is_default },
            });
          }
        }
      }
    }

    const sortedRows = Array.from(rowMap.values()).sort((a, b) => {
      const catCmp = a.category.localeCompare(b.category);
      return catCmp !== 0 ? catCmp : a.slug.localeCompare(b.slug);
    });

    return {
      categories: Array.from(categorySet).sort((a, b) => a.localeCompare(b)),
      gridRows: sortedRows,
      totalDefaultGrants: grantsCount,
    };
  }, [rawMatrix, roleNames]);

  const visibleRoles = useMemo(
    () => (roleFilter ? roleNames.filter((name) => name === roleFilter) : roleNames),
    [roleNames, roleFilter],
  );

  const filteredGridRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return gridRows.filter((row) => {
      if (categoryFilter && row.category !== categoryFilter) return false;
      if (!query) return true;
      return (
        row.slug.toLowerCase().includes(query) ||
        row.category.toLowerCase().includes(query) ||
        (row.displayText ?? "").toLowerCase().includes(query) ||
        (row.description ?? "").toLowerCase().includes(query)
      );
    });
  }, [gridRows, categoryFilter, search]);

  const filteredMatrix = useMemo<PermissionMatrixType>(() => {
    const query = search.trim().toLowerCase();
    const next: PermissionMatrixType = {};

    for (const roleName of visibleRoles) {
      const roleCategories = rawMatrix[roleName] ?? {};
      const nextCategories: Record<string, Record<string, MatrixPermission>> = {};

      for (const [category, perms] of Object.entries(roleCategories)) {
        if (categoryFilter && category !== categoryFilter) continue;
        const nextPerms: Record<string, MatrixPermission> = {};
        for (const [slug, perm] of Object.entries(perms)) {
          if (
            !query ||
            slug.toLowerCase().includes(query) ||
            category.toLowerCase().includes(query) ||
            (perm.display_text ?? "").toLowerCase().includes(query) ||
            (perm.description ?? "").toLowerCase().includes(query)
          ) {
            nextPerms[slug] = perm;
          }
        }
        if (Object.keys(nextPerms).length > 0) {
          nextCategories[category] = nextPerms;
        }
      }

      if (Object.keys(nextCategories).length > 0) {
        next[roleName] = nextCategories;
      }
    }

    return next;
  }, [rawMatrix, visibleRoles, categoryFilter, search]);

  const hasActiveFilter = Boolean(search.trim() || categoryFilter || roleFilter);

  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("");
    setRoleFilter("");
  };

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

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">Permission matrix</h1>
          <p className="text-xs text-slate-500">
            Compare default action permissions across all workspace roles and categories.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
            <Link href="/roles">Manage roles</Link>
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Roles in Matrix</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-slate-900">
                {roleNames.length}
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
              <p className="text-[11px] font-medium text-slate-500">Categories</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-slate-900">
                {categories.length}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/70">
              <FolderTree className="size-4" />
            </span>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Unique Permissions</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-slate-900">
                {gridRows.length}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70">
              <KeyRound className="size-4" />
            </span>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Default Grants</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-slate-900">
                {totalDefaultGrants}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70">
              <CheckCircle2 className="size-4" />
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Unified Matrix Explorer Card */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "grid" | "roles")}>
        <Card className="gap-0 py-0">
          <CardHeader className="flex flex-col gap-3 border-b border-stone-200/70 px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <div className="relative w-full sm:max-w-xs">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  aria-label="Search permissions"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search slug, label, or category…"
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

              {categories.length > 0 && (
                <NativeSelect
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  className="[&_[data-slot=native-select]]:h-8 [&_[data-slot=native-select]]:border-stone-200 [&_[data-slot=native-select]]:bg-stone-50/70 [&_[data-slot=native-select]]:text-xs"
                >
                  <NativeSelectOption value="">All categories</NativeSelectOption>
                  {categories.map((cat) => (
                    <NativeSelectOption key={cat} value={cat}>
                      {cat}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}

              {roleNames.length > 0 && (
                <NativeSelect
                  aria-label="Filter by role"
                  value={roleFilter}
                  onChange={(event) => setRoleFilter(event.target.value)}
                  className="[&_[data-slot=native-select]]:h-8 [&_[data-slot=native-select]]:border-stone-200 [&_[data-slot=native-select]]:bg-stone-50/70 [&_[data-slot=native-select]]:text-xs"
                >
                  <NativeSelectOption value="">All roles</NativeSelectOption>
                  {roleNames.map((name) => (
                    <NativeSelectOption key={name} value={name}>
                      {name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}
            </div>

            <TabsList className="bg-stone-100/80">
              <TabsTrigger value="grid">Comparison Grid</TabsTrigger>
              <TabsTrigger value="roles">By Role</TabsTrigger>
            </TabsList>
          </CardHeader>

          {isLoading && <MatrixLoadingState />}

          {!isLoading && error && (
            <div className="flex h-[340px] items-center justify-center p-6">
              <Alert variant="destructive" className="max-w-md">
                <AlertCircle className="size-4" />
                <AlertTitle>Unable to load permission matrix</AlertTitle>
                <AlertDescription className="mt-1 flex flex-col gap-3">
                  <span>{error}</span>
                  <div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void refresh()}
                    >
                      Try again
                    </Button>
                  </div>
                </AlertDescription>
              </Alert>
            </div>
          )}

          {!isLoading && !error && data && (
            <>
              <TabsContent value="grid" className="mt-0">
                {filteredGridRows.length === 0 || visibleRoles.length === 0 ? (
                  <div className="flex h-[320px] items-center justify-center p-6">
                    <Empty className="border-0 p-4">
                      <EmptyHeader>
                        <EmptyMedia
                          variant="icon"
                          className="size-10 rounded-xl bg-stone-100 text-slate-500"
                        >
                          <ShieldCheck className="size-5" />
                        </EmptyMedia>
                        <EmptyTitle className="text-sm font-semibold text-slate-800">
                          {hasActiveFilter ? "No matching permissions" : "No permissions found"}
                        </EmptyTitle>
                        <EmptyDescription className="text-xs text-slate-500">
                          {hasActiveFilter
                            ? "No permissions match your current search, category, or role filter."
                            : "Default role permissions have not been configured yet."}
                        </EmptyDescription>
                      </EmptyHeader>
                      {hasActiveFilter && (
                        <EmptyContent>
                          <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                            Clear filters
                          </Button>
                        </EmptyContent>
                      )}
                    </Empty>
                  </div>
                ) : (
                  <div className="h-[380px] sm:h-[440px] lg:h-[calc(100vh-23rem)] lg:min-h-[380px] lg:max-h-[580px]">
                    <Table containerClassName="h-full overflow-auto" className="min-w-full text-xs">
                      <TableHeader className="sticky top-0 z-20 bg-stone-50/95 backdrop-blur-sm shadow-[inset_0_-1px_0_0_rgba(226,232,240,0.9)]">
                        <TableRow className="border-b-0 hover:bg-transparent">
                          <TableHead className="sticky left-0 z-30 min-w-[260px] bg-stone-50/95 px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500 shadow-[inset_-1px_0_0_0_rgba(226,232,240,0.8)]">
                            Permission
                          </TableHead>
                          <TableHead className="min-w-[120px] px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Category
                          </TableHead>
                          {visibleRoles.map((roleName) => (
                            <TableHead
                              key={roleName}
                              className="min-w-[120px] px-4 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                            >
                              {roleName}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredGridRows.map((row) => (
                          <TableRow
                            key={`${row.category}::${row.slug}`}
                            className="border-line hover:bg-brand-50/30"
                          >
                            <TableCell className="sticky left-0 z-10 bg-white/95 px-4 py-2.5 shadow-[inset_-1px_0_0_0_rgba(226,232,240,0.7)]">
                              <div className="space-y-0.5">
                                <p className="font-mono text-xs font-medium text-slate-800">
                                  {row.slug}
                                </p>
                                {row.displayText && (
                                  <p className="max-w-[260px] truncate text-[11px] text-slate-500">
                                    {row.displayText}
                                  </p>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="px-4 py-2.5">
                              <Badge tone="neutral">{row.category}</Badge>
                            </TableCell>
                            {visibleRoles.map((roleName) => {
                              const granted = row.grantsByRole[roleName];
                              return (
                                <TableCell key={roleName} className="px-4 py-2.5 text-center">
                                  {granted === true ? (
                                    <Badge
                                      tone="positive"
                                      aria-label={`${roleName}: granted`}
                                      className="px-2"
                                    >
                                      <Check className="size-3" />
                                      Granted
                                    </Badge>
                                  ) : granted === false ? (
                                    <Badge
                                      tone="neutral"
                                      aria-label={`${roleName}: denied`}
                                      className="px-2 text-slate-500"
                                    >
                                      <Minus className="size-3" />
                                      Denied
                                    </Badge>
                                  ) : (
                                    <span className="text-slate-300">—</span>
                                  )}
                                </TableCell>
                              );
                            })}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="roles" className="mt-0 p-4 sm:p-5">
                <PermissionMatrix
                  matrix={filteredMatrix}
                  grants={{}}
                  onToggle={NO_OP_TOGGLE}
                  disabled
                  emptyTitle={hasActiveFilter ? "No matching permissions" : "No permissions found"}
                  emptyDescription={
                    hasActiveFilter
                      ? "No permissions match your current search, category, or role filter."
                      : "Default role permissions have not been configured yet."
                  }
                />
              </TabsContent>
            </>
          )}
        </Card>
      </Tabs>
    </div>
  );
}

export default function MatrixPage() {
  return (
    <ProtectedRoute requiredPermission="console:get_default_role_permission_matrix">
      <MatrixContent />
    </ProtectedRoute>
  );
}
