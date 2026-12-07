import {
  createRoleSchema,
  toCreateRolePayload,
  toUpdateRolePayload,
  updateRoleSchema,
} from "@/features/rbac/schema";

describe("rbac schemas", () => {
  it("rejects empty hierarchy instead of coercing to 0", () => {
    const res = createRoleSchema.safeParse({
      name: "Maintainer",
      slug: "maintainer",
      hierarchy: "",
      description: "Maintains workspace",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.flatten().fieldErrors.hierarchy).toContain("Hierarchy is required");
    }
  });

  it("rejects non-integer or non-numeric hierarchy", () => {
    const decimal = createRoleSchema.safeParse({
      name: "Role",
      slug: "role",
      hierarchy: "2.5",
      description: "Desc",
    });
    expect(decimal.success).toBe(false);

    const invalid = createRoleSchema.safeParse({
      name: "Role",
      slug: "role",
      hierarchy: "abc",
      description: "Desc",
    });
    expect(invalid.success).toBe(false);
  });

  it("supports negative, zero, and positive hierarchy integers and normalizes slug", () => {
    const parsed = createRoleSchema.parse({
      name: "  System Admin ",
      slug: " System_Admin ",
      hierarchy: "-1",
      description: " Root platform role ",
      is_internal: true,
    });
    expect(parsed).toEqual({
      name: "System Admin",
      slug: "system_admin",
      hierarchy: -1,
      description: "Root platform role",
      is_internal: true,
    });
    expect(toCreateRolePayload(parsed)).toEqual({
      name: "System Admin",
      slug: "system_admin",
      hierarchy: -1,
      description: "Root platform role",
      is_internal: true,
    });

    const zero = createRoleSchema.parse({
      name: "Super Admin",
      slug: "superadmin",
      hierarchy: 0,
      description: "Org root",
    });
    expect(zero.hierarchy).toBe(0);
    expect(toCreateRolePayload(zero)).toEqual({
      name: "Super Admin",
      slug: "superadmin",
      hierarchy: 0,
      description: "Org root",
    });
  });

  it("validates slug characters and updateRoleSchema payload", () => {
    const badSlug = createRoleSchema.safeParse({
      name: "Bad",
      slug: "bad slug!",
      hierarchy: 4,
      description: "Desc",
    });
    expect(badSlug.success).toBe(false);

    const updated = updateRoleSchema.parse({
      name: "Maintainer",
      slug: "maintainer",
      hierarchy: "3",
      description: "Updated scope",
    });
    expect(toUpdateRolePayload(updated)).toEqual({
      name: "Maintainer",
      slug: "maintainer",
      hierarchy: 3,
      description: "Updated scope",
    });
  });
});
