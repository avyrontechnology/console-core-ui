"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, Loader2, Save, ShieldPlus } from "lucide-react";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  createRoleSchema,
  toCreateRolePayload,
  toUpdateRolePayload,
  updateRoleSchema,
  type CreateRoleFormInput,
} from "@/features/rbac/schema";
import type { CreateRoleInput, Role, UpdateRoleInput } from "@/types/rbac";

const INPUT_CLASS =
  "h-9 border-stone-200 bg-stone-50/60 px-3 text-xs transition-colors focus:border-brand-500 focus:bg-white";

type RoleFormProps =
  | {
      mode?: "create";
      initialRole?: undefined;
      onSubmit: (values: CreateRoleInput) => Promise<void>;
      isSaving: boolean;
      serverError: string | null;
      successMessage?: string | null;
      submitLabel?: string;
      cancelHref?: string;
    }
  | {
      mode: "edit";
      initialRole: Role;
      onSubmit: (values: UpdateRoleInput) => Promise<void>;
      isSaving: boolean;
      serverError: string | null;
      successMessage?: string | null;
      submitLabel?: string;
      cancelHref?: string;
    };

export function RoleForm(props: RoleFormProps) {
  const isEdit = props.mode === "edit";
  const role = isEdit ? props.initialRole : undefined;
  const submitLabel = props.submitLabel ?? (isEdit ? "Save changes" : "Create role");

  const {
    register,
    control,
    setValue,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateRoleFormInput>({
    resolver: zodResolver(isEdit ? updateRoleSchema : createRoleSchema),
    defaultValues: {
      name: role?.name ?? "",
      slug: role?.slug ?? "",
      hierarchy: role?.hierarchy ?? "",
      description: role?.description ?? "",
      is_internal: role?.is_internal ?? false,
    },
  });

  const isInternal = useWatch({ control, name: "is_internal" });

  useEffect(() => {
    if (!role) return;
    reset({
      name: role.name ?? "",
      slug: role.slug ?? "",
      hierarchy: role.hierarchy ?? "",
      description: role.description ?? "",
      is_internal: role.is_internal ?? false,
    });
  }, [role, reset]);

  const handleValidSubmit = async (rawValues: CreateRoleFormInput) => {
    if (props.mode === "edit") {
      const parsed = updateRoleSchema.parse(rawValues);
      await props.onSubmit(toUpdateRolePayload(parsed));
    } else {
      const parsed = createRoleSchema.parse(rawValues);
      await props.onSubmit(toCreateRolePayload(parsed));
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
            placeholder="Operations Manager"
            disabled={props.isSaving}
            aria-invalid={Boolean(errors.name)}
            className={INPUT_CLASS}
            {...register("name")}
          />
          {errors.name?.message && <FieldError>{errors.name.message}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.slug)}>
          <FieldLabel htmlFor="slug" className="text-xs font-medium text-slate-700">
            Slug
          </FieldLabel>
          <Input
            id="slug"
            placeholder="operations_manager"
            disabled={props.isSaving}
            aria-invalid={Boolean(errors.slug)}
            className={`${INPUT_CLASS} font-mono lowercase`}
            {...register("slug")}
          />
          <FieldDescription className="text-[11px] text-slate-500">
            Lowercase identifier using letters, numbers, underscores, or hyphens.
          </FieldDescription>
          {errors.slug?.message && <FieldError>{errors.slug.message}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.hierarchy)} className="sm:col-span-2">
          <FieldLabel htmlFor="hierarchy" className="text-xs font-medium text-slate-700">
            Hierarchy (lower = more senior)
          </FieldLabel>
          <Input
            id="hierarchy"
            type="number"
            step={1}
            placeholder="3"
            disabled={props.isSaving}
            aria-invalid={Boolean(errors.hierarchy)}
            className={`${INPUT_CLASS} font-mono tabular-nums`}
            {...register("hierarchy")}
          />
          <FieldDescription className="text-[11px] text-slate-500">
            Lower integers represent higher authority (e.g., -1 System, 0 Super Admin, 8 Viewer).
          </FieldDescription>
          {errors.hierarchy?.message && <FieldError>{errors.hierarchy.message}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.description)} className="sm:col-span-2">
          <FieldLabel htmlFor="description" className="text-xs font-medium text-slate-700">
            Description
          </FieldLabel>
          <Textarea
            id="description"
            rows={3}
            placeholder="Describe the responsibilities and access scope granted by this role…"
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

      {!isEdit && (
        <div className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-stone-50/60 px-4 py-3">
          <div>
            <p className="text-xs font-medium text-slate-900">Internal role</p>
            <p className="text-[11px] text-slate-500">
              Reserve this role for internal platform operators and staff accounts.
            </p>
          </div>
          <Switch
            aria-label="Internal role"
            checked={Boolean(isInternal)}
            disabled={props.isSaving}
            onCheckedChange={(checked) => setValue("is_internal", checked, { shouldDirty: true })}
          />
        </div>
      )}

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
              {isEdit ? <Save className="size-3.5" /> : <ShieldPlus className="size-3.5" />}
              {submitLabel}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
