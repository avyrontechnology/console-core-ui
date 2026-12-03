"use client";

import { AlertCircle, Building2, CheckCircle2 } from "lucide-react";
import { useState } from "react";

import ProtectedRoute from "@/components/ProtectedRoute";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PartnerMetaForm,
  PartnerMetaSection,
} from "@/features/partner-meta/components/PartnerMetaComponents";
import { usePartnerMeta, useSavePartnerMeta } from "@/features/partner-meta/hooks";
import { usePartners } from "@/features/partners/hooks";

function PartnerMetaContent() {
  const [partnerId, setPartnerId] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const { partners } = usePartners();
  const { data: meta, isLoading, error, refresh } = usePartnerMeta(partnerId || null);
  const { save, isSaving, error: saveError } = useSavePartnerMeta();

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <p className="text-sm font-medium text-slate-800">Partner business metadata</p>
        <p className="text-xs text-slate-500">
          Inspect and update business profile attributes and Talko enablement per partner.
        </p>
      </div>

      <Card>
        <CardHeader className="border-b border-stone-200/70">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-200/70">
              <Building2 className="size-4" />
            </span>
            <div>
              <CardTitle className="text-sm font-semibold text-slate-900">Select Partner</CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Choose a partner organization to manage its business metadata.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-2">
          <Field>
            <FieldLabel htmlFor="partner" className="text-xs font-medium text-slate-700">
              Partner
            </FieldLabel>
            <NativeSelect
              id="partner"
              value={partnerId}
              onChange={(event) => {
                setPartnerId(event.target.value);
                setSavedNotice(false);
              }}
              className="w-full [&_[data-slot=native-select]]:h-9 [&_[data-slot=native-select]]:border-stone-200 [&_[data-slot=native-select]]:bg-stone-50/60 [&_[data-slot=native-select]]:px-3 [&_[data-slot=native-select]]:text-xs [&_[data-slot=native-select]]:focus:border-brand-500 [&_[data-slot=native-select]]:focus:bg-white"
            >
              <NativeSelectOption value="">Select a partner</NativeSelectOption>
              {partners.map((partner) => (
                <NativeSelectOption key={partner.id} value={partner.id}>
                  {partner.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>

          {partnerId === "" && (
            <p className="mt-3 text-xs text-slate-500">
              Select a partner to view or edit business meta.
            </p>
          )}
        </CardContent>
      </Card>

      {partnerId !== "" && isLoading && (
        <Card role="status" aria-busy="true" aria-label="Loading partner meta">
          <CardContent className="space-y-3 pt-2">
            <span className="sr-only">Loading…</span>
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </CardContent>
        </Card>
      )}

      {partnerId !== "" && error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load partner metadata</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {partnerId !== "" && !isLoading && !error && (
        <Card>
          <CardHeader className="border-b border-stone-200/70">
            <CardTitle className="text-base font-semibold text-slate-900">
              Metadata Configuration
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Update business sector, tenure, annual revenue, and Talko status.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 pt-2">
            {savedNotice && (
              <Alert className="border-emerald-200 bg-emerald-50/80 text-emerald-900">
                <CheckCircle2 className="size-4 text-emerald-600" />
                <AlertDescription className="text-xs font-medium text-emerald-800">
                  Partner metadata saved.
                </AlertDescription>
              </Alert>
            )}
            <PartnerMetaSection partnerId={partnerId} meta={meta} />
            <PartnerMetaForm
              initial={meta}
              isSaving={isSaving}
              serverError={saveError}
              onSubmit={async (values) => {
                setSavedNotice(false);
                try {
                  await save(partnerId, values, meta !== null);
                  setSavedNotice(true);
                  await refresh?.();
                } catch {
                  // Hook error state surfaces via saveError Alert.
                }
              }}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function PartnerMetaPage() {
  return (
    <ProtectedRoute requiredPermission="console:get_partner_meta_data">
      <PartnerMetaContent />
    </ProtectedRoute>
  );
}
