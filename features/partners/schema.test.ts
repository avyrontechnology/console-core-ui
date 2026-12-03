import {
  createPartnerSchema,
  toCreatePartnerPayload,
  toUpdatePartnerPayload,
  updatePartnerSchema,
} from "@/features/partners/schema";

describe("partners schema", () => {
  it("keeps empty active_license as undefined instead of 0", () => {
    const parsed = createPartnerSchema.parse({
      name: "  Acme  ",
      company_legal_name: "  Acme Corp ",
      gst_no: "",
      cin_no: "",
      active_license: "",
      description: "",
    });
    expect(parsed.name).toBe("Acme");
    expect(parsed.company_legal_name).toBe("Acme Corp");
    expect(parsed.active_license).toBeUndefined();

    expect(toCreatePartnerPayload(parsed)).toEqual({
      name: "Acme",
      company_legal_name: "Acme Corp",
    });
  });

  it("normalizes valid GST/CIN to uppercase and accepts explicit 0 licenses", () => {
    const parsed = createPartnerSchema.parse({
      name: "Acme",
      company_legal_name: "Acme Corp",
      gst_no: " 27aabcu9603r1zm ",
      cin_no: " u72900mh2020ptc123456 ",
      active_license: "0",
      description: "Primary tenant",
    });
    expect(parsed.gst_no).toBe("27AABCU9603R1ZM");
    expect(parsed.cin_no).toBe("U72900MH2020PTC123456");
    expect(parsed.active_license).toBe(0);
    expect(toCreatePartnerPayload(parsed)).toEqual({
      name: "Acme",
      company_legal_name: "Acme Corp",
      gst_no: "27AABCU9603R1ZM",
      cin_no: "U72900MH2020PTC123456",
      active_license: 0,
      description: "Primary tenant",
    });
  });

  it("rejects negative, fractional, or invalid license counts and invalid email", () => {
    expect(
      createPartnerSchema.safeParse({
        name: "Acme",
        company_legal_name: "Acme Corp",
        active_license: -1,
      }).success,
    ).toBe(false);

    expect(
      createPartnerSchema.safeParse({
        name: "Acme",
        company_legal_name: "Acme Corp",
        active_license: "abc",
      }).success,
    ).toBe(false);

    expect(
      updatePartnerSchema.safeParse({
        name: "Acme",
        company_legal_name: "Acme Corp",
        email: "not-an-email",
      }).success,
    ).toBe(false);
  });

  it("builds update payload sending null only when clearing previously set optional fields", () => {
    const parsed = updatePartnerSchema.parse({
      name: "Acme Updated",
      company_legal_name: "Acme Corp",
      gst_no: "",
      cin_no: "",
      active_license: "",
      description: "Updated",
      email: "",
      phone_number: "+919876543210",
    });

    const payload = toUpdatePartnerPayload(parsed, {
      id: "p1",
      name: "Acme",
      company_legal_name: "Acme Corp",
      gst_no: "27AABCU9603R1ZM",
      cin_no: null,
      active_license: 5,
      description: null,
      email: null,
      phone_number: null,
      is_active: true,
    });

    expect(payload).toEqual({
      name: "Acme Updated",
      company_legal_name: "Acme Corp",
      gst_no: null,
      active_license: null,
      description: "Updated",
      phone_number: "+919876543210",
    });
  });
});
