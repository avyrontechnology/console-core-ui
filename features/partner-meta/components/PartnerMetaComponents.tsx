"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Briefcase, Calendar, DollarSign, Loader2, Save } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { partnerMetaSchema } from "@/features/partner-meta/schema";
import type { PartnerMeta } from "@/types/partner-meta";

type MetaInput = z.input<typeof partnerMetaSchema>;

const INPUT_CLASS =
  "h-9 border-stone-200 bg-stone-50/60 px-3 text-xs transition-colors focus:border-brand-500 focus:bg-white";

export function PartnerMetaSection({
  partnerId,
  meta,
}: {
  partnerId: string;
  meta: PartnerMeta | null;
}) {
  return (
    <div className="rounded-xl border border-stone-200/80 bg-stone-50/50 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-slate-900">Business meta</p>
        {meta && (
          <Badge tone={meta.is_talko_enabled ? "positive" : "neutral"}>
            Talko {meta.is_talko_enabled ? "Enabled" : "Disabled"}
          </Badge>
        )}
      </div>

      {!meta ? (
        <p className="mt-2 text-slate-500">No meta yet — fill below to create.</p>
      ) : (
        <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-stone-200/70 bg-white px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <Briefcase className="size-3 text-slate-400" aria-hidden="true" />
              Business
            </dt>
            <dd className="mt-1 font-medium text-slate-900">
              {meta.type_of_business?.trim() || "—"}
            </dd>
          </div>
          <div className="rounded-lg border border-stone-200/70 bg-white px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <Calendar className="size-3 text-slate-400" aria-hidden="true" />
              Years
            </dt>
            <dd className="mt-1 font-medium tabular-nums text-slate-900">
              {meta.years_in_business ?? "—"}
            </dd>
          </div>
          <div className="rounded-lg border border-stone-200/70 bg-white px-3 py-2.5">
            <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <DollarSign className="size-3 text-slate-400" aria-hidden="true" />
              Revenue
            </dt>
            <dd className="mt-1 font-medium tabular-nums text-slate-900">
              {meta.annual_revenue != null ? meta.annual_revenue.toLocaleString() : "—"}
            </dd>
          </div>
        </dl>
      )}

      <Separator className="my-3" />
      <p className="font-mono text-[11px] text-slate-400">Partner: {partnerId}</p>
    </div>
  );
}

export function PartnerMetaForm({
  initial,
  onSubmit,
  isSaving,
  serverError,
}: {
  initial?: PartnerMeta | null;
  onSubmit: (values: {
    type_of_business?: string;
    years_in_business?: number;
    annual_revenue?: number;
    is_talko_enabled?: boolean;
  }) => Promise<void>;
  isSaving: boolean;
  serverError: string | null;
}) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MetaInput>({
    resolver: zodResolver(partnerMetaSchema),
    defaultValues: {
      type_of_business: initial?.type_of_business ?? "",
      years_in_business: initial?.years_in_business ?? 0,
      annual_revenue: initial?.annual_revenue ?? 0,
      is_talko_enabled: initial?.is_talko_enabled ?? false,
    },
  });

  useEffect(() => {
    reset({
      type_of_business: initial?.type_of_business ?? "",
      years_in_business: initial?.years_in_business ?? 0,
      annual_revenue: initial?.annual_revenue ?? 0,
      is_talko_enabled: initial?.is_talko_enabled ?? false,
    });
  }, [initial, reset]);

  return (
    <form
      onSubmit={handleSubmit((values) =>
        onSubmit({
          type_of_business: values.type_of_business || undefined,
          years_in_business:
            values.years_in_business === undefined ? undefined : Number(values.years_in_business),
          annual_revenue:
            values.annual_revenue === undefined ? undefined : Number(values.annual_revenue),
          is_talko_enabled: Boolean(values.is_talko_enabled),
        }),
      )}
      className="space-y-4"
    >
      {serverError && (
        <Alert variant="destructive" className="py-2.5">
          <AlertCircle className="size-4" />
          <AlertDescription className="text-xs font-medium">{serverError}</AlertDescription>
        </Alert>
      )}

      <Field data-invalid={Boolean(errors.type_of_business)}>
        <FieldLabel htmlFor="type_of_business" className="text-xs font-medium text-slate-700">
          Type of business
        </FieldLabel>
        <Input
          id="type_of_business"
          placeholder="e.g. SaaS, Retail, Logistics"
          disabled={isSaving}
          aria-invalid={Boolean(errors.type_of_business)}
          className={INPUT_CLASS}
          {...register("type_of_business")}
        />
        {errors.type_of_business?.message && (
          <FieldError>{errors.type_of_business.message}</FieldError>
        )}
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field data-invalid={Boolean(errors.years_in_business)}>
          <FieldLabel htmlFor="years_in_business" className="text-xs font-medium text-slate-700">
            Years in business
          </FieldLabel>
          <Input
            id="years_in_business"
            type="number"
            min={0}
            disabled={isSaving}
            aria-invalid={Boolean(errors.years_in_business)}
            className={INPUT_CLASS}
            {...register("years_in_business")}
          />
          {errors.years_in_business?.message && (
            <FieldError>{errors.years_in_business.message}</FieldError>
          )}
        </Field>

        <Field data-invalid={Boolean(errors.annual_revenue)}>
          <FieldLabel htmlFor="annual_revenue" className="text-xs font-medium text-slate-700">
            Annual revenue
          </FieldLabel>
          <Input
            id="annual_revenue"
            type="number"
            min={0}
            disabled={isSaving}
            aria-invalid={Boolean(errors.annual_revenue)}
            className={INPUT_CLASS}
            {...register("annual_revenue")}
          />
          {errors.annual_revenue?.message && (
            <FieldError>{errors.annual_revenue.message}</FieldError>
          )}
        </Field>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-stone-50/60 px-4 py-3">
        <div>
          <FieldLabel htmlFor="is_talko_enabled" className="text-xs font-medium text-slate-900">
            Talko enabled
          </FieldLabel>
          <FieldDescription className="text-[11px] text-slate-500">
            Enable Talko voice and messaging capabilities for this partner.
          </FieldDescription>
        </div>
        <Controller
          name="is_talko_enabled"
          control={control}
          render={({ field }) => (
            <Switch
              id="is_talko_enabled"
              aria-label="Talko enabled"
              checked={Boolean(field.value)}
              disabled={isSaving}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </div>

      <div className="flex justify-end border-t border-stone-200/70 pt-3">
        <Button
          type="submit"
          size="lg"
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
              Save meta
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
