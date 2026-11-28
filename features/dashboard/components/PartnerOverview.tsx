"use client";

import type { HomepageDetails } from "@/types/dashboard";

function formatDate(value?: string | number | null): string {
  if (!value) return "—";
  const date = typeof value === "number" ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString();
}

export function PartnerOverview({ details }: { details: HomepageDetails }) {
  const { user_info: user, partner_info: partner, services_info: services } = details;
  const subscriptions = Object.entries(partner.subscription_status ?? {});

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-stone-200/80 bg-white/85 p-5 shadow-card backdrop-blur-md">
        <h2 className="text-base font-semibold text-stone-900">
          {partner.partner_name || "Partner"}
        </h2>
        <p className="mt-1 text-sm text-stone-500">
          {user.name} {user.designation ? `· ${user.designation}` : ""} · {user.email}
        </p>
        {partner.subscription_mode && (
          <p className="mt-2 text-xs font-medium text-stone-600">
            Mode: {partner.subscription_mode}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-stone-200/80 bg-white/85 p-5 shadow-card backdrop-blur-md">
          <p className="text-xs font-medium text-stone-500">Talko</p>
          <p className="mt-1 font-semibold text-stone-900">
            {services.is_talko_enabled ? "Enabled" : "Disabled"}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white/85 p-5 shadow-card backdrop-blur-md">
          <p className="text-xs font-medium text-stone-500">ObotaAI</p>
          <p className="mt-1 font-semibold text-stone-900">
            {services.is_obotaai_enabled ? "Enabled" : "Disabled"}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200/80 bg-white/85 p-5 shadow-card backdrop-blur-md">
          <p className="text-xs font-medium text-stone-500">Add number</p>
          <p className="mt-1 font-semibold text-stone-900">
            {services.is_add_number_enabled ? "Enabled" : "Disabled"}
          </p>
        </div>
      </div>

      {subscriptions.length > 0 && (
        <div className="rounded-2xl border border-stone-200/80 bg-white/85 p-5 shadow-card backdrop-blur-md">
          <h3 className="mb-3 text-sm font-semibold text-stone-900">Subscriptions</h3>
          <div className="space-y-1.5 text-xs text-stone-600">
            {subscriptions.map(([service, info]) => (
              <p key={service}>
                {service}: {info.status} ({formatDate(info.entitlement_start_date)} →{" "}
                {formatDate(info.entitlement_end_date)})
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
