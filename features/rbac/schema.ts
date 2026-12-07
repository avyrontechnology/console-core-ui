import { z } from "zod";

import type { CreateRoleInput, UpdateRoleInput } from "@/types/rbac";

export const ROLE_SLUG_RE = /^[a-z0-9][a-z0-9_-]*$/;

const hierarchyField = z
  .union([z.number(), z.string(), z.undefined(), z.null()])
  .transform((val) => {
    if (val === undefined || val === null) return undefined;
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (trimmed === "") return undefined;
      return Number(trimmed);
    }
    return val;
  })
  .pipe(
    z
      .number({
        required_error: "Hierarchy is required",
        invalid_type_error: "Enter a valid hierarchy number",
      })
      .int("Hierarchy must be a whole number"),
  );

const slugField = z
  .string()
  .trim()
  .transform((val) => val.toLowerCase())
  .pipe(
    z
      .string()
      .min(1, "Slug is required")
      .max(64, "Slug must be 64 characters or fewer")
      .regex(
        ROLE_SLUG_RE,
        "Slug must start with a letter or digit and use lowercase letters, numbers, underscores, or hyphens",
      ),
  );

/** Mirrors backend RoleData constraints. */
export const createRoleSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(64, "Name must be 64 characters or fewer"),
  slug: slugField,
  hierarchy: hierarchyField,
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(256, "Description must be 256 characters or fewer"),
  is_internal: z.boolean().optional(),
});

export const updateRoleSchema = createRoleSchema.omit({ is_internal: true });

export type CreateRoleFormInput = z.input<typeof createRoleSchema>;
export type CreateRoleForm = z.output<typeof createRoleSchema>;
export type UpdateRoleFormInput = z.input<typeof updateRoleSchema>;
export type UpdateRoleForm = z.output<typeof updateRoleSchema>;

/** Map validated form output to backend CreateRoleInput payload. */
export function toCreateRolePayload(values: CreateRoleForm): CreateRoleInput {
  return {
    name: values.name,
    slug: values.slug,
    hierarchy: values.hierarchy,
    description: values.description,
    ...(values.is_internal !== undefined ? { is_internal: values.is_internal } : {}),
  };
}

/** Map validated form output to backend UpdateRoleInput payload. */
export function toUpdateRolePayload(values: UpdateRoleForm): UpdateRoleInput {
  return {
    name: values.name,
    slug: values.slug,
    hierarchy: values.hierarchy,
    description: values.description,
  };
}
