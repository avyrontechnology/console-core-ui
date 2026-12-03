"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, CheckCircle2 } from "lucide-react";

import ProtectedRoute from "@/components/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/PageHeader";
import { PartnerForm } from "@/features/partners/components/PartnerForm";
import { useCreatePartner } from "@/features/partners/hooks";

function NewPartnerContent() {
  const router = useRouter();
  const { create, isSaving, error } = useCreatePartner();

  return (
    <div className="space-y-5">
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
            Back to Partners
          </Link>
        </Button>
      </div>

      <PageHeader
        title="New partner"
        description="Onboard a B2B partner organization with legal entity details, tax identifiers, and license allocation."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="border-b border-stone-200/70">
            <CardTitle className="text-base font-semibold text-slate-900">
              Organization details
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Fields below are validated against backend partner schema constraints.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <PartnerForm
              mode="create"
              isSaving={isSaving}
              serverError={error}
              cancelHref="/partners"
              onSubmit={async (values) => {
                try {
                  await create(values);
                  router.push("/partners");
                } catch {
                  // Hook error state surfaces via serverError Alert.
                }
              }}
            />
          </CardContent>
        </Card>

        <Card className="h-fit lg:col-span-1">
          <CardHeader>
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-200/70">
                <Building2 className="size-4" />
              </span>
              <CardTitle className="text-sm font-semibold text-slate-900">
                Onboarding guide
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-slate-600">
            <p className="leading-relaxed">
              Provide both display name and registered company legal name. Tax identifiers are
              automatically normalized to uppercase before validation.
            </p>
            <div className="rounded-xl border border-stone-200/80 bg-stone-50/70 p-3 text-[11px] text-slate-500">
              <p className="font-semibold text-slate-700">Tax identifier formats</p>
              <p className="mt-1 font-mono">GST: 27AABCU9603R1ZM (15 chars)</p>
              <p className="mt-0.5 font-mono">CIN: U72900MH2020PTC123456 (21 chars)</p>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/60 p-3 text-[11px] text-emerald-900">
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
              <p>
                After creation, open the partner detail view to configure Partner Meta, contact
                details, and activation status.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function NewPartnerPage() {
  return (
    <ProtectedRoute requiredPermission="console:add_partner">
      <NewPartnerContent />
    </ProtectedRoute>
  );
}
