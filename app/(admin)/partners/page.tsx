"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  PauseCircle,
  Plus,
  RefreshCw,
  Search,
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
import { PartnerTable } from "@/features/partners/components/PartnerTable";
import {
  useDeletePartner,
  usePartners,
  useTogglePartnerActivation,
} from "@/features/partners/hooks";
import { cn } from "@/lib/utils";
import type { Partner } from "@/types/partner";

type StatusFilter = "all" | "active" | "inactive";

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const PAGE_SIZE_OPTIONS = [10, 20, 50];

function PartnersContent() {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [partnerToDelete, setPartnerToDelete] = useState<Partner | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { partners, totalCount, isLoading, error, refresh } = usePartners();
  const deleteState = useDeletePartner();
  const toggleState = useTogglePartnerActivation();

  const filteredPartners = useMemo(() => {
    const query = search.trim().toLowerCase();
    return partners.filter((partner) => {
      const isActive = Boolean(partner.is_active);
      if (statusFilter === "active" && !isActive) return false;
      if (statusFilter === "inactive" && isActive) return false;

      if (!query) return true;
      return [
        partner.name ?? "",
        partner.company_legal_name ?? "",
        partner.gst_no ?? "",
        partner.cin_no ?? "",
        partner.email ?? "",
        partner.phone_number ?? "",
        partner.partner_status ?? "",
      ].some((field) => String(field).toLowerCase().includes(query));
    });
  }, [partners, search, statusFilter]);

  const activeCount = partners.filter((p) => Boolean(p.is_active)).length;
  const inactiveCount = partners.filter((p) => !p.is_active).length;
  const totalLicenses = partners.reduce((sum, p) => sum + (p.active_license ?? 0), 0);
  const isPartialWindow = totalCount > partners.length;
  const scopeSuffix = isPartialWindow ? " (Loaded)" : "";

  const totalFiltered = filteredPartners.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pagedPartners = filteredPartners.slice(safePage * pageSize, (safePage + 1) * pageSize);
  const hasPrev = safePage > 0;
  const hasNext = (safePage + 1) * pageSize < totalFiltered;
  const rangeStart = totalFiltered === 0 ? 0 : safePage * pageSize + 1;
  const rangeEnd = Math.min(totalFiltered, (safePage + 1) * pageSize);
  const hasActiveFilter = Boolean(search.trim() || statusFilter !== "all");

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setPage(0);
  };

  const handleToggleStatus = async (partner: Partner) => {
    setActionError(null);
    try {
      await toggleState.toggle(partner.id, !partner.is_active);
      await refresh?.();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update partner status");
    }
  };

  const handleConfirmDelete = async () => {
    if (!partnerToDelete) return;
    setActionError(null);
    try {
      await deleteState.remove(partnerToDelete.id);
      setPartnerToDelete(null);
      await refresh?.();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to delete partner");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-800">
            {totalCount} {totalCount === 1 ? "partner" : "partners"} in this workspace
          </p>
          <p className="text-xs text-slate-500">
            Manage partner organizations, tax identifiers, license allocations, and account status.
          </p>
        </div>
        <div className="flex items-center gap-2">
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
          <Button
            asChild
            size="lg"
            className="bg-brand-600 text-white shadow-sm hover:bg-brand-700"
          >
            <Link href="/partners/new">
              <Plus className="size-3.5" />
              New partner
            </Link>
          </Button>
        </div>
      </div>

      {/* Compact KPI Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Total Partners</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-slate-900">
                {totalCount}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-200/70">
              <Building2 className="size-4" />
            </span>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Active{scopeSuffix}</p>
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
              <p className="text-[11px] font-medium text-slate-500">Active Licenses{scopeSuffix}</p>
              <p className="mt-0.5 text-xl font-bold tracking-tight tabular-nums text-slate-900">
                {totalLicenses.toLocaleString()}
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/70">
              <KeyRound className="size-4" />
            </span>
          </CardContent>
        </Card>

        <Card size="sm" className="py-3">
          <CardContent className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500">Inactive{scopeSuffix}</p>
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
              aria-label="Search partners"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              placeholder="Search name, legal name, GST, CIN, or email…"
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
        </CardHeader>

        {actionError && (
          <div className="px-4 pt-3 sm:px-5">
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{actionError}</AlertDescription>
            </Alert>
          </div>
        )}

        {isLoading && <span className="sr-only">Loading partners…</span>}

        {error ? (
          <div className="flex h-[340px] items-center justify-center p-6 sm:h-[400px] lg:h-[calc(100vh-24rem)] lg:min-h-[360px] lg:max-h-[540px]">
            <Alert variant="destructive" className="max-w-md">
              <AlertCircle className="size-4" />
              <AlertTitle>Unable to load partners</AlertTitle>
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
          <PartnerTable
            partners={pagedPartners}
            isLoading={isLoading}
            embedded
            heightClassName="h-[340px] sm:h-[400px] lg:h-[calc(100vh-24rem)] lg:min-h-[360px] lg:max-h-[540px]"
            onSelect={(partner) => router.push(`/partners/${partner.id}`)}
            onToggleStatus={(partner) => void handleToggleStatus(partner)}
            onDelete={(partner) => setPartnerToDelete(partner)}
            emptyText={hasActiveFilter ? "No matching partners" : "No partners found"}
            emptyDescription={
              hasActiveFilter
                ? "No partners match your current search or status filter."
                : "Create your first partner organization to manage onboarding and licenses."
            }
            emptyAction={
              hasActiveFilter ? (
                <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button asChild size="sm" className="bg-brand-600 text-white hover:bg-brand-700">
                  <Link href="/partners/new">
                    <Plus className="size-3.5" />
                    New partner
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
                ? "0 partners"
                : `Showing ${rangeStart}–${rangeEnd} of ${totalFiltered} ${totalFiltered === 1 ? "partner" : "partners"}`}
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
        open={Boolean(partnerToDelete)}
        onOpenChange={(open) => {
          if (!open) setPartnerToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete partner</AlertDialogTitle>
            <AlertDialogDescription>
              {partnerToDelete
                ? `Delete ${partnerToDelete.name ?? "this partner"} (${partnerToDelete.company_legal_name || "—"})? This action cannot be undone.`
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

export default function PartnersPage() {
  return (
    <ProtectedRoute requiredPermission="console:get_all_partners">
      <PartnersContent />
    </ProtectedRoute>
  );
}
