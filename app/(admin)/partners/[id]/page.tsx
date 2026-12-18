"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Mail,
  Phone,
  Power,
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  PartnerMetaForm,
  PartnerMetaSection,
} from "@/features/partner-meta/components/PartnerMetaComponents";
import { usePartnerMeta, useSavePartnerMeta } from "@/features/partner-meta/hooks";
import { PartnerConfigCard } from "@/features/partner-configs/components/PartnerConfigCard";
import { PartnerForm } from "@/features/partners/components/PartnerForm";
import {
  useDeletePartner,
  usePartner,
  useTogglePartnerActivation,
  useUpdatePartner,
} from "@/features/partners/hooks";
import { cn } from "@/lib/utils";

function getOrgInitials(name?: string | null, legalName?: string | null): string {
  const source = (name ?? legalName ?? "").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return "P";
}

function PartnerDetailSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading partner details">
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
        <Card className="lg:col-span-2">
          <CardContent className="space-y-4 pt-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-20 w-full" />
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

function PartnerDetailContent({ id }: { id: string }) {
  const router = useRouter();
  const { data: partner, isLoading, error, refresh } = usePartner(id);
  const { data: meta, isLoading: metaLoading, refresh: refreshMeta } = usePartnerMeta(id);
  const { save: saveMeta, isSaving: isMetaSaving, error: metaError } = useSavePartnerMeta();
  const { update, isSaving, error: saveError } = useUpdatePartner();
  const { remove, isSaving: isDeleting, error: deleteError } = useDeletePartner();
  const { toggle, isSaving: isToggling, error: toggleError } = useTogglePartnerActivation();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [partnerSaved, setPartnerSaved] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [metaSaved, setMetaSaved] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  if (isLoading) return <PartnerDetailSkeleton />;

  if (error || !partner) {
    return (
      <div className="max-w-lg space-y-4">
        <Button type="button" variant="ghost" size="sm" asChild className="-ml-2">
          <Link href="/partners">
            <ArrowLeft className="size-3.5" />
            Back to Partners
          </Link>
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load partner</AlertTitle>
          <AlertDescription>{error ?? "Partner not found"}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const flipActivation = async () => {
    const nextActive = !partner.is_active;
    setStatusMessage(null);
    try {
      await toggle(partner.id, nextActive);
      setStatusMessage(`Partner ${nextActive ? "activated" : "deactivated"}.`);
      await refresh?.();
    } catch {
      // Hook error state surfaces in the action Alert banner.
    }
  };

  const destroy = async () => {
    try {
      await remove(partner.id);
      router.push("/partners");
    } catch {
      // Hook error state surfaces in the action Alert banner.
    }
  };

  const copyPartnerId = () => {
    void navigator.clipboard?.writeText(partner.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  };

  const actionError = toggleError ?? deleteError;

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
          <Link href="/partners">
            <ArrowLeft className="size-3.5" />
            Partners
          </Link>
        </Button>
      </div>

      {/* Hero Summary Card */}
      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar size="lg" className="shrink-0">
              <AvatarFallback className="border border-brand-200/80 bg-brand-50 text-sm font-semibold text-brand-700">
                {getOrgInitials(partner.name, partner.company_legal_name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900">
                  {partner.name}
                </h1>
                <Badge tone={partner.is_active ? "positive" : "neutral"}>
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      partner.is_active ? "bg-emerald-500" : "bg-stone-400",
                    )}
                    aria-hidden="true"
                  />
                  {partner.is_active ? "Active" : "Inactive"}
                </Badge>
                {partner.partner_status?.trim() && (
                  <Badge tone="info">{partner.partner_status.trim()}</Badge>
                )}
                {partner.active_license != null && (
                  <Badge tone="brand" className="tabular-nums">
                    <KeyRound className="size-2.5" />
                    {partner.active_license.toLocaleString()} licenses
                  </Badge>
                )}
              </div>
              <p className="truncate text-xs text-slate-500">
                {partner.company_legal_name || "—"}
                {partner.gst_no?.trim() ? ` · GST ${partner.gst_no.trim()}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={isToggling}
              onClick={() => void flipActivation()}
            >
              <Power className="size-3.5" />
              {partner.is_active ? "Deactivate" : "Activate"}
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

      {actionError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}

      {statusMessage && (
        <Alert className="border-emerald-200 bg-emerald-50/80 text-emerald-900">
          <CheckCircle2 className="size-4 text-emerald-600" />
          <AlertDescription className="text-xs font-medium text-emerald-800">
            {statusMessage}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Organization & Compliance Edit Card */}
          <Card>
            <CardHeader className="border-b border-stone-200/70">
              <CardTitle className="text-base font-semibold text-slate-900">
                Organization &amp; Compliance
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Update partner profile details, tax identifiers, contact info, and active licenses.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 pt-2">
              <div className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-stone-50/60 px-4 py-3">
                <div>
                  <p className="text-xs font-medium text-slate-900">Partner active</p>
                  <p className="text-[11px] text-slate-500">
                    Control whether this partner organization can access console services.
                  </p>
                </div>
                <Switch
                  aria-label="Partner active"
                  checked={Boolean(partner.is_active)}
                  disabled={isToggling}
                  onCheckedChange={() => void flipActivation()}
                />
              </div>

              <PartnerForm
                mode="edit"
                initialPartner={partner}
                isSaving={isSaving}
                serverError={saveError}
                successMessage={partnerSaved ? "Partner details saved." : null}
                submitLabel="Save"
                cancelHref="/partners"
                onSubmit={async (values) => {
                  setPartnerSaved(false);
                  try {
                    await update(partner.id, values);
                    setPartnerSaved(true);
                    await refresh?.();
                  } catch {
                    // Hook error state surfaces via saveError Alert.
                  }
                }}
              />
            </CardContent>
          </Card>

          {/* Business Meta Card */}
          <Card>
            <CardHeader className="border-b border-stone-200/70">
              <CardTitle className="text-base font-semibold text-slate-900">Partner Meta</CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Manage business profile attributes and Talko enablement for {partner.name}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 pt-2">
              {metaSaved && (
                <Alert className="border-emerald-200 bg-emerald-50/80 text-emerald-900">
                  <CheckCircle2 className="size-4 text-emerald-600" />
                  <AlertDescription className="text-xs font-medium text-emerald-800">
                    Partner metadata saved.
                  </AlertDescription>
                </Alert>
              )}

              {metaLoading ? (
                <div className="space-y-3" role="status" aria-busy="true" aria-label="Loading meta">
                  <span className="sr-only">Loading meta…</span>
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              ) : (
                <>
                  <PartnerMetaSection partnerId={partner.id} meta={meta} />
                  <PartnerMetaForm
                    initial={meta}
                    isSaving={isMetaSaving}
                    serverError={metaError}
                    onSubmit={async (values) => {
                      setMetaSaved(false);
                      try {
                        await saveMeta(partner.id, values, Boolean(meta?.id));
                        setMetaSaved(true);
                        await refreshMeta?.();
                      } catch {
                        // Hook error state surfaces via metaError Alert.
                      }
                    }}
                  />
                </>
              )}
            </CardContent>
          </Card>

          <PartnerConfigCard partnerId={partner.id} />
        </div>

        {/* Right Sidebar: Identifiers & Quick Links */}
        <div className="space-y-6 lg:col-span-1">
          <Card className="h-fit">
            <CardHeader className="border-b border-stone-200/70">
              <CardTitle className="text-base font-semibold text-slate-900">
                Directory Metadata
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Organization identifiers and contact summary.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-2 text-xs">
              <dl className="space-y-3">
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Partner ID</dt>
                  <dd className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="break-all font-mono text-[11px] text-slate-600">
                      {partner.id}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Copy Partner ID"
                      onClick={copyPartnerId}
                      className="shrink-0 text-slate-400 hover:text-slate-700"
                    >
                      {copiedId ? (
                        <Check className="size-3 text-emerald-600" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </Button>
                  </dd>
                </div>
                <Separator />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Legal name</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">
                    {partner.company_legal_name?.trim() || "—"}
                  </dd>
                </div>
                <Separator />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">GST number</dt>
                  <dd className="mt-0.5 font-mono text-slate-800">
                    {partner.gst_no?.trim() || "—"}
                  </dd>
                </div>
                <Separator />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">CIN number</dt>
                  <dd className="mt-0.5 font-mono text-slate-800">
                    {partner.cin_no?.trim() || "—"}
                  </dd>
                </div>
                <Separator />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Email</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 text-slate-800">
                    <Mail className="size-3.5 text-slate-400" aria-hidden="true" />
                    <span className="truncate">{partner.email?.trim() || "—"}</span>
                  </dd>
                </div>
                <Separator />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Phone</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 font-mono text-slate-800">
                    <Phone className="size-3.5 text-slate-400" aria-hidden="true" />
                    <span>{partner.phone_number?.trim() || "—"}</span>
                  </dd>
                </div>
                <Separator />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Active licenses</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-slate-900">
                    {partner.active_license ?? "—"}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card className="h-fit">
            <CardHeader className="border-b border-stone-200/70">
              <CardTitle className="text-sm font-semibold text-slate-900">
                Related Console Modules
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-1 pt-2">
              <Button type="button" variant="ghost" size="sm" asChild className="justify-between">
                <Link href="/partner-meta">
                  Partner Meta Directory
                  <ArrowUpRight className="size-3.5 text-slate-400" />
                </Link>
              </Button>
              <Button type="button" variant="ghost" size="sm" asChild className="justify-between">
                <Link href="/users">
                  Workspace Users
                  <ArrowUpRight className="size-3.5 text-slate-400" />
                </Link>
              </Button>
              <Button type="button" variant="ghost" size="sm" asChild className="justify-between">
                <Link href="/orders">
                  Orders &amp; Billing
                  <ArrowUpRight className="size-3.5 text-slate-400" />
                </Link>
              </Button>
              <Button type="button" variant="ghost" size="sm" asChild className="justify-between">
                <Link href="/grace">
                  Grace Access
                  <ArrowUpRight className="size-3.5 text-slate-400" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete partner</AlertDialogTitle>
            <AlertDialogDescription>
              Delete {partner.name} ({partner.company_legal_name || "—"})? This action cannot be
              undone.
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

export default function PartnerDetailPage() {
  const params = useParams<{ id: string }>();
  return (
    <ProtectedRoute requiredPermission="console:get_partners_by_id">
      <PartnerDetailContent id={params.id} />
    </ProtectedRoute>
  );
}
