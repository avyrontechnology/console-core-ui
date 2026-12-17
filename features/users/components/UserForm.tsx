"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { usePartners } from "@/features/partners/hooks";
import { createUserSchema, type CreateUserForm } from "@/features/users/schema";
import type { Role } from "@/types/user";

const INPUT_CLASS =
  "h-9 border-stone-200 bg-stone-50/60 px-3 text-xs transition-colors focus:border-brand-500 focus:bg-white";

export function UserForm({
  roles,
  defaultPartnerId = "",
  onSubmit,
  isSaving,
  serverError,
  submitLabel = "Create user",
  cancelHref,
}: {
  roles: Role[];
  defaultPartnerId?: string;
  onSubmit: (values: CreateUserForm) => Promise<void>;
  isSaving: boolean;
  serverError: string | null;
  submitLabel?: string;
  cancelHref?: string;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const { partners } = usePartners();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateUserForm>({
    resolver: zodResolver(createUserSchema),
    defaultValues: defaultPartnerId ? { partner_id: defaultPartnerId } : undefined,
  });

  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        await onSubmit(values);
      })}
      className="space-y-5"
    >
      {serverError && (
        <Alert variant="destructive" className="py-2.5">
          <AlertCircle className="size-4" />
          <AlertDescription className="text-xs font-medium">{serverError}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field data-invalid={Boolean(errors.name)}>
          <FieldLabel htmlFor="name" className="text-xs font-medium text-slate-700">
            Name
          </FieldLabel>
          <Input
            id="name"
            placeholder="Jane Doe"
            disabled={isSaving}
            aria-invalid={Boolean(errors.name)}
            className={INPUT_CLASS}
            {...register("name")}
          />
          {errors.name?.message && <FieldError>{errors.name.message}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.email)}>
          <FieldLabel htmlFor="email" className="text-xs font-medium text-slate-700">
            Email
          </FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="jane@organization.com"
            disabled={isSaving}
            aria-invalid={Boolean(errors.email)}
            className={INPUT_CLASS}
            {...register("email")}
          />
          {errors.email?.message && <FieldError>{errors.email.message}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.phone_number)}>
          <FieldLabel htmlFor="phone_number" className="text-xs font-medium text-slate-700">
            Phone number
          </FieldLabel>
          <Input
            id="phone_number"
            autoComplete="tel"
            placeholder="+91 98765 43210"
            disabled={isSaving}
            aria-invalid={Boolean(errors.phone_number)}
            className={INPUT_CLASS}
            {...register("phone_number")}
          />
          {errors.phone_number?.message && <FieldError>{errors.phone_number.message}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.designation)}>
          <FieldLabel htmlFor="designation" className="text-xs font-medium text-slate-700">
            Designation (optional)
          </FieldLabel>
          <Input
            id="designation"
            placeholder="Operations Lead"
            disabled={isSaving}
            aria-invalid={Boolean(errors.designation)}
            className={INPUT_CLASS}
            {...register("designation")}
          />
          {errors.designation?.message && <FieldError>{errors.designation.message}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.role_id)}>
          <FieldLabel htmlFor="role_id" className="text-xs font-medium text-slate-700">
            Role
          </FieldLabel>
          <NativeSelect
            id="role_id"
            disabled={isSaving}
            aria-invalid={Boolean(errors.role_id)}
            className="w-full [&_[data-slot=native-select]]:h-9 [&_[data-slot=native-select]]:border-stone-200 [&_[data-slot=native-select]]:bg-stone-50/60 [&_[data-slot=native-select]]:px-3 [&_[data-slot=native-select]]:text-xs [&_[data-slot=native-select]]:focus:border-brand-500 [&_[data-slot=native-select]]:focus:bg-white"
            {...register("role_id")}
          >
            <NativeSelectOption value="">Select a role</NativeSelectOption>
            {roles.map((role) => (
              <NativeSelectOption key={role.id} value={role.id}>
                {role.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errors.role_id?.message && <FieldError>{errors.role_id.message}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.partner_id)}>
          <FieldLabel htmlFor="partner_id" className="text-xs font-medium text-slate-700">
            Partner
          </FieldLabel>
          <NativeSelect
            id="partner_id"
            disabled={isSaving}
            aria-invalid={Boolean(errors.partner_id)}
            className="w-full [&_[data-slot=native-select]]:h-9 [&_[data-slot=native-select]]:border-stone-200 [&_[data-slot=native-select]]:bg-stone-50/60 [&_[data-slot=native-select]]:px-3 [&_[data-slot=native-select]]:text-xs [&_[data-slot=native-select]]:focus:border-brand-500 [&_[data-slot=native-select]]:focus:bg-white"
            {...register("partner_id")}
          >
            <NativeSelectOption value="">Select a partner</NativeSelectOption>
            {partners.map((partner) => (
              <NativeSelectOption key={partner.id} value={partner.id}>
                {partner.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errors.partner_id?.message && <FieldError>{errors.partner_id.message}</FieldError>}
        </Field>

        <Field data-invalid={Boolean(errors.password)} className="sm:col-span-2">
          <FieldLabel htmlFor="password" className="text-xs font-medium text-slate-700">
            Password
          </FieldLabel>
          <div className="relative flex items-center">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              disabled={isSaving}
              aria-invalid={Boolean(errors.password)}
              className={`${INPUT_CLASS} pr-9`}
              {...register("password")}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              tabIndex={-1}
              className="absolute right-1 text-stone-400 hover:text-stone-700"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            </Button>
          </div>
          <FieldDescription className="text-[11px] text-slate-500">
            Used for initial workspace login. Must be at least 8 characters.
          </FieldDescription>
          {errors.password?.message && <FieldError>{errors.password.message}</FieldError>}
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-200/70 pt-4">
        {cancelHref && (
          <Button type="button" variant="outline" size="lg" asChild>
            <Link href={cancelHref}>Cancel</Link>
          </Button>
        )}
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
              <UserPlus className="size-3.5" />
              {submitLabel}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
