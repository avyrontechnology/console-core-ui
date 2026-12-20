"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { usePermissions } from "@/hooks/usePermissions";
import { usePartnerConfigs, useSavePartnerConfigs } from "../hooks";
import { CallBillingForm } from "./CallBillingForm";
import { PARTNER_CONFIG_KEYS, type PartnerConfigFlags } from "@/types/partner-config";

function humanize(key: string): string {
  return key
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function PartnerConfigCard({ partnerId }: { partnerId: string }) {
  const { flags, billing, isLoading, error: loadError, refresh } = usePartnerConfigs(partnerId);
  const { save, isSaving, error: saveError } = useSavePartnerConfigs();
  const { hasPermission } = usePermissions();
  const canEdit = hasPermission("console:upsert_partner_config");

  const [draft, setDraft] = useState<Partial<PartnerConfigFlags>>({});
  const [saved, setSaved] = useState(false);

  const changed = PARTNER_CONFIG_KEYS.filter((key) => key in draft && draft[key] !== flags?.[key]);
  const valueOf = (key: keyof PartnerConfigFlags) => draft[key] ?? flags?.[key] ?? false;

  const onSave = async () => {
    const changes = Object.fromEntries(
      changed.map((k) => [k, draft[k]]),
    ) as Partial<PartnerConfigFlags>;
    setSaved(false);
    try {
      await save(partnerId, changes);
      setDraft({});
      setSaved(true);
      await refresh();
    } catch {
      // saveError surfaces via the Alert below.
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-stone-200/70">
        <CardTitle className="text-base font-semibold text-slate-900">Partner Configs</CardTitle>
        <CardDescription className="text-xs text-slate-500">
          Product and feature flags for this partner. A user can use a product only when both the
          user flag and this partner flag are on; a missing flag counts as off.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-2">
        {isLoading ? (
          <div className="space-y-3" role="status" aria-busy="true" aria-label="Loading configs">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : loadError ? (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertDescription className="text-xs">{loadError}</AlertDescription>
          </Alert>
        ) : (
          <>
            {saved && (
              <Alert className="border-emerald-200 bg-emerald-50/80 text-emerald-900">
                <CheckCircle2 className="size-4 text-emerald-600" />
                <AlertDescription className="text-xs font-medium text-emerald-800">
                  Partner configs saved.
                </AlertDescription>
              </Alert>
            )}
            {saveError && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription className="text-xs">{saveError}</AlertDescription>
              </Alert>
            )}
            <ul className="divide-y divide-stone-200/70">
              {PARTNER_CONFIG_KEYS.map((key) => (
                <li key={key} className="flex items-center justify-between py-2">
                  <Label htmlFor={`partner-flag-${key}`} className="text-sm font-normal">
                    {humanize(key)}
                  </Label>
                  <Switch
                    id={`partner-flag-${key}`}
                    checked={valueOf(key)}
                    disabled={!canEdit || isSaving}
                    onCheckedChange={(checked) => {
                      setSaved(false);
                      setDraft((prev) => ({ ...prev, [key]: checked }));
                    }}
                  />
                </li>
              ))}
            </ul>
            {canEdit && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  disabled={changed.length === 0 || isSaving}
                  onClick={onSave}
                >
                  <Save className="size-3.5" />
                  {isSaving ? "Saving…" : "Save configs"}
                </Button>
              </div>
            )}
            <Separator />
            <CallBillingForm
              key={partnerId}
              partnerId={partnerId}
              billing={billing}
              canEdit={canEdit}
              onSaved={() => refresh(true)}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}
