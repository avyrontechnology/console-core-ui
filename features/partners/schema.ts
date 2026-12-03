import { z } from "zod";

import type { CreatePartnerInput, Partner, UpdatePartnerInput } from "@/types/partner";

export const GST_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
export const CIN_RE = /^[A-Z]{1}[0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;

function optionalUpperRegex(regex: RegExp, message: string) {
  return z
    .string()
    .transform((val) => val.trim().toUpperCase())
    .pipe(z.string().regex(regex, message).or(z.literal("")))
    .optional();
}

const optionalNonNegativeInt = z
  .union([z.number(), z.string(), z.undefined(), z.null()])
  .transform((val) => {
    if (val === "" || val === undefined || val === null) return undefined;
    return typeof val === "number" ? val : Number(val);
  })
  .pipe(
    z
      .number({ invalid_type_error: "Enter a valid license count" })
      .int("Licenses must be a whole number")
      .min(0, "Licenses cannot be negative")
      .optional(),
  );

/** Mirrors backend BasePartnerData constraints (lengths, GST/CIN formats). */
export const createPartnerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(128, "Name must be 128 characters or fewer"),
  company_legal_name: z
    .string()
    .trim()
    .min(1, "Legal name is required")
    .max(128, "Legal name must be 128 characters or fewer"),
  gst_no: optionalUpperRegex(GST_RE, "Invalid GST number"),
  cin_no: optionalUpperRegex(CIN_RE, "Invalid CIN number"),
  active_license: optionalNonNegativeInt,
  description: z.string().trim().max(256, "Description must be 256 characters or fewer").optional(),
});

export const updatePartnerSchema = createPartnerSchema.extend({
  email: z
    .string()
    .trim()
    .pipe(z.string().email("Enter a valid email").or(z.literal("")))
    .optional(),
  phone_number: z.string().trim().max(32, "Phone number must be 32 characters or fewer").optional(),
});

export type CreatePartnerFormInput = z.input<typeof createPartnerSchema>;
export type CreatePartnerForm = z.output<typeof createPartnerSchema>;
export type UpdatePartnerFormInput = z.input<typeof updatePartnerSchema>;
export type UpdatePartnerForm = z.output<typeof updatePartnerSchema>;

/** Strip empty optional strings so optional backend validators are not fed "". */
export function toCreatePartnerPayload(values: CreatePartnerForm): CreatePartnerInput {
  return {
    name: values.name,
    company_legal_name: values.company_legal_name,
    ...(values.gst_no ? { gst_no: values.gst_no } : {}),
    ...(values.cin_no ? { cin_no: values.cin_no } : {}),
    ...(values.active_license !== undefined ? { active_license: values.active_license } : {}),
    ...(values.description ? { description: values.description } : {}),
  };
}

/** Build a PATCH payload preserving intentional clears as null when a field previously had a value. */
export function toUpdatePartnerPayload(
  values: UpdatePartnerForm,
  initial?: Partner | null,
): UpdatePartnerInput {
  const nullableString = (next: string | undefined, prev: string | null | undefined) => {
    if (next) return next;
    return prev ? null : undefined;
  };

  const gst = nullableString(values.gst_no, initial?.gst_no);
  const cin = nullableString(values.cin_no, initial?.cin_no);
  const description = nullableString(values.description, initial?.description);
  const email = nullableString(values.email, initial?.email);
  const phone = nullableString(values.phone_number, initial?.phone_number);

  return {
    name: values.name,
    company_legal_name: values.company_legal_name,
    ...(gst !== undefined ? { gst_no: gst } : {}),
    ...(cin !== undefined ? { cin_no: cin } : {}),
    ...(values.active_license !== undefined
      ? { active_license: values.active_license }
      : initial?.active_license != null
        ? { active_license: null }
        : {}),
    ...(description !== undefined ? { description } : {}),
    ...(email !== undefined ? { email } : {}),
    ...(phone !== undefined ? { phone_number: phone } : {}),
  };
}
