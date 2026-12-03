"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Building2, CheckCircle2, Loader2, Save } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createPartnerSchema,
  toCreatePartnerPayload,
  toUpdatePartnerPayload,
  updatePartnerSchema,
  type CreatePartnerFormInput,
  type UpdatePartnerFormInput,
} from "@/features/partners/schema";
import type { CreatePartnerInput, Partner, UpdatePartnerInput } from "@/types/partner";

const INPUT_CLASS =
  "h-9 border-stone-200 bg-stone-50/60 px-3 text-xs transition-colors focus:border-brand-500 focus:bg-white";

type PartnerFormProps =
  | {
      mode?: "create";
      initialPartner?: undefined;
      onSubmit: (values: CreatePartnerInput) => Promise<void>;
      isSaving: boolean;
      serverError: string | null;
      successMessage?: string | null;
      submitLabel?: string;
      cancelHref?: string;
    }
  | {
      mode: "edit";
      initialPartner: Partner;
      onSubmit: (values: UpdatePartnerInput) => Promise<void>;
      isSaving: boolean;
      serverError: string | null;
      successMessage?: string | null;
      submitLabel?: string;
      cancelHref?: string;
    };

export function PartnerForm(props: PartnerFormProps) {
  const isEdit = props.mode === "edit";
  const partner = isEdit ? props.initialPartner : undefined;
  const submitLabel = props.submitLabel ?? (isEdit ? "Save changes" : "Create partner");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdatePartnerFormInput>({
    resolver: zodResolver(isEdit ? updatePartnerSchema : createPartnerSchema),
    defaultValues: {
      name: partner?.name ?? "",
      company_legal_name: partner?.company_legal_name ?? "",
      gst_no: partner?.gst_no ?? "",
      cin_no: partner?.cin_no ?? "",
      active_license: partner?.active_license ?? "",
      description: partner?.description ?? "",
      email: partner?.email ?? "",
      phone_number: partner?.phone_number ?? "",
    },
  });

  useEffect(() => {
    if (!partner) return;
    reset({
      name: partner.name ?? "",
      company_legal_name: partner.company_legal_name ?? "",
      gst_no: partner.gst_no ?? "",
      cin_no: partner.cin_no ?? "",
      active_license: partner.active_license ?? "",
      description: partner.description ?? "",
      email: partner.email ?? "",
      phone_number: partner.phone_number ?? "",
    });
  }, [partner, reset]);

  const handleValidSubmit = async (rawValues: UpdatePartnerFormInput) => {
    if (props.mode === "edit") {
      const parsed = updatePartnerSchema.parse(rawValues);
      await props.onSubmit(toUpdatePartnerPayload(parsed, props.initialPartner));
    } else {
      const parsed = createPartnerSchema.parse(rawValues as CreatePartnerFormInput);
      await props.onSubmit(toCreatePartnerPayload(parsed));
    }
  };

  return (
    <form onSubmit={handleSubmit(handleValidSubmit)} className="space-y-5">
      {props.serverError && (
        <Alert variant="destructive" className="py-2.5">
          <AlertCircle className="size-4" />
          <AlertDescription className="text-xs font-medium">{props.serverError}</AlertDescription>
        </Alert>
      )}

      {props.successMessage && (
        <Alert className="border-emerald-200 bg-emerald-50/80 py-2.5 text-emerald-900">
          <CheckCircle2 className="size-4 text-emerald-600" />
          <AlertDescription className="text-xs font-medium text-emerald-800">
            {props.successMessage}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field data-invalid={Boolean(errors.name)}>
          <FieldLabel htmlFor="name" className="text-xs font-medium text-slate-700">
            Name
          </FieldLabel>
          <Input
            id="name"
            placeholder="Acme Mobility"
            disabled={props.isSaving}
            aria-invalid={Boolean(errors.name)}
            className={INPUT_CLASS}
            {...register("name")}
          />
          {errors.name?.message && <FieldError>{errors.name.message}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.company_legal_name)}>
          <FieldLabel htmlFor="company_legal_name" className="text-xs font-medium text-slate-700">
            Company legal name
          </FieldLabel>
          <Input
            id="company_legal_name"
            placeholder="Acme Mobility Pvt. Ltd."
            disabled={props.isSaving}
            aria-invalid={Boolean(errors.company_legal_name)}
            className={INPUT_CLASS}
            {...register("company_legal_name")}
          />
          {errors.company_legal_name?.message && (
            <FieldError>{errors.company_legal_name.message}</FieldError>
          )}
        </Field>

        <Field data-invalid={Boolean(errors.gst_no)}>
          <FieldLabel htmlFor="gst_no" className="text-xs font-medium text-slate-700">
            GST number (optional)
          </FieldLabel>
          <Input
            id="gst_no"
            placeholder="27AABCU9603R1ZM"
            disabled={props.isSaving}
            aria-invalid={Boolean(errors.gst_no)}
            className={`${INPUT_CLASS} font-mono uppercase`}
            {...register("gst_no")}
          />
          <FieldDescription className="text-[11px] text-slate-500">
            15-character Indian GSTIN format.
          </FieldDescription>
          {errors.gst_no?.message && <FieldError>{errors.gst_no.message}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.cin_no)}>
          <FieldLabel htmlFor="cin_no" className="text-xs font-medium text-slate-700">
            CIN number (optional)
          </FieldLabel>
          <Input
            id="cin_no"
            placeholder="U72900MH2020PTC123456"
            disabled={props.isSaving}
            aria-invalid={Boolean(errors.cin_no)}
            className={`${INPUT_CLASS} font-mono uppercase`}
            {...register("cin_no")}
          />
          <FieldDescription className="text-[11px] text-slate-500">
            21-character Corporate Identity Number.
          </FieldDescription>
          {errors.cin_no?.message && <FieldError>{errors.cin_no.message}</FieldError>}
        </Field>

        {isEdit && (
          <>
            <Field data-invalid={Boolean(errors.email)}>
              <FieldLabel htmlFor="email" className="text-xs font-medium text-slate-700">
                Contact email (optional)
              </FieldLabel>
              <Input
                id="email"
                type="email"
                placeholder="ops@organization.com"
                disabled={props.isSaving}
                aria-invalid={Boolean(errors.email)}
                className={INPUT_CLASS}
                {...register("email")}
              />
              {errors.email?.message && <FieldError>{errors.email.message}</FieldError>}
            </Field>

            <Field data-invalid={Boolean(errors.phone_number)}>
              <FieldLabel htmlFor="phone_number" className="text-xs font-medium text-slate-700">
                Phone number (optional)
              </FieldLabel>
              <Input
                id="phone_number"
                placeholder="+91 98765 43210"
                disabled={props.isSaving}
                aria-invalid={Boolean(errors.phone_number)}
                className={INPUT_CLASS}
                {...register("phone_number")}
              />
              {errors.phone_number?.message && (
                <FieldError>{errors.phone_number.message}</FieldError>
              )}
            </Field>
          </>
        )}

        <Field
          data-invalid={Boolean(errors.active_license)}
          className={isEdit ? "sm:col-span-2" : ""}
        >
          <FieldLabel htmlFor="active_license" className="text-xs font-medium text-slate-700">
            Active licenses
          </FieldLabel>
          <Input
            id="active_license"
            type="number"
            min={0}
            step={1}
            placeholder="0"
            disabled={props.isSaving}
            aria-invalid={Boolean(errors.active_license)}
            className={INPUT_CLASS}
            {...register("active_license")}
          />
          {errors.active_license?.message && (
            <FieldError>{errors.active_license.message}</FieldError>
          )}
        </Field>

        <Field data-invalid={Boolean(errors.description)} className="sm:col-span-2">
          <FieldLabel htmlFor="description" className="text-xs font-medium text-slate-700">
            Description (optional)
          </FieldLabel>
          <Textarea
            id="description"
            rows={3}
            placeholder="Brief overview of the partner organization and engagement scope…"
            disabled={props.isSaving}
            aria-invalid={Boolean(errors.description)}
            className="min-h-20 border-stone-200 bg-stone-50/60 px-3 py-2 text-xs transition-colors focus:border-brand-500 focus:bg-white"
            {...register("description")}
          />
          <FieldDescription className="text-[11px] text-slate-500">
            Up to 256 characters.
          </FieldDescription>
          {errors.description?.message && <FieldError>{errors.description.message}</FieldError>}
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-200/70 pt-4">
        {props.cancelHref && (
          <Button type="button" variant="outline" size="lg" asChild>
            <Link href={props.cancelHref}>Cancel</Link>
          </Button>
        )}
        <Button
          type="submit"
          size="lg"
          disabled={props.isSaving}
          className="bg-brand-600 text-white shadow-sm hover:bg-brand-700"
        >
          {props.isSaving ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              Saving…
            </>
          ) : (
            <>
              {isEdit ? <Save className="size-3.5" /> : <Building2 className="size-3.5" />}
              {submitLabel}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
