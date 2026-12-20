"use client";

import { useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Save } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { CallBillingConfig, VoiceBillingMode } from "@/types/partner-config";
import { useSaveCallBilling } from "../hooks";
import { callBillingSchema, previewCharge, toRateUnits } from "../schema";

const EXAMPLE_SECONDS = [61, 90] as const;
const DEFAULT_MODE: VoiceBillingMode = "MINUTE_BASED";
const INPUT_CLASS = "h-9 border-stone-200 bg-stone-50/60 px-3 text-xs";

const MODE_OPTIONS: ReadonlyArray<{ value: VoiceBillingMode; label: string; hint: string }> = [
  {
    value: "MINUTE_BASED",
    label: "Per minute",
    hint: "Every started minute is billed in full (61 s = 2 minutes).",
  },
  { value: "SECOND_BASED", label: "Per second", hint: "Billed pro-rata for the seconds talked." },
];

interface CallBillingFormProps {
  partnerId: string;
  /** Saved config, or null when not configured (or unusable). */
  billing: CallBillingConfig | null;
  canEdit: boolean;
  /** Called after a successful save so the parent can reload the configs. */
  onSaved: () => Promise<void> | void;
}

export function CallBillingForm({ partnerId, billing, canEdit, onSaved }: CallBillingFormProps) {
  const { save, isSaving, error: saveError } = useSaveCallBilling();
  const [draft, setDraft] = useState<{ rate?: string; mode?: VoiceBillingMode }>({});
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState(false);

  const rate = draft.rate ?? billing?.voice_rate ?? "";
  const mode = draft.mode ?? billing?.voice_billing_mode ?? DEFAULT_MODE;

  const parsed = callBillingSchema.safeParse({
    voice_rate: rate,
    voice_billing_mode: mode,
    currency: "INR",
  });
  const rateError = parsed.success
    ? undefined
    : parsed.error.issues.find((issue) => issue.path[0] === "voice_rate")?.message;

  const dirty = billing
    ? rate.trim() !== billing.voice_rate || mode !== billing.voice_billing_mode
    : rate.trim() !== "";
  const isZeroRate = parsed.success && toRateUnits(parsed.data.voice_rate) === 0;

  const onSave = async () => {
    setSubmitted(true);
    setSaved(false);
    if (!parsed.success) return;
    try {
      await save(partnerId, parsed.data);
      setDraft({});
      setSubmitted(false);
      setSaved(true);
      await onSaved();
    } catch {
      // saveError is shown in the destructive alert; the user's input is kept.
    }
  };

  return (
    <section aria-labelledby="call-billing-title" className="space-y-4">
      <div>
        <h3 id="call-billing-title" className="text-sm font-semibold text-slate-900">
          Call billing (Obotaai)
        </h3>
        <p className="text-xs text-slate-500">
          The rate this partner is charged for connected calls. Calls that never connect are never
          charged. Only platform users can change it.
        </p>
      </div>

      {!billing && (
        <Alert className="border-amber-200 bg-amber-50/80 text-amber-900">
          <AlertTriangle className="size-4 text-amber-600" />
          <AlertDescription className="text-xs font-medium text-amber-800">
            Not configured: this partner&apos;s calls can&apos;t be billed and campaigns can&apos;t
            start until a rate is saved.
          </AlertDescription>
        </Alert>
      )}
      {saved && (
        <Alert className="border-emerald-200 bg-emerald-50/80 text-emerald-900">
          <CheckCircle2 className="size-4 text-emerald-600" />
          <AlertDescription className="text-xs font-medium text-emerald-800">
            Call billing saved.
          </AlertDescription>
        </Alert>
      )}
      {saveError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription className="text-xs">{saveError}</AlertDescription>
        </Alert>
      )}

      <Field data-invalid={submitted && Boolean(rateError)}>
        <FieldLabel htmlFor="call-billing-rate" className="text-xs font-medium text-slate-700">
          Rate per minute (₹)
        </FieldLabel>
        <Input
          id="call-billing-rate"
          inputMode="decimal"
          autoComplete="off"
          placeholder="e.g. 1.25"
          className={INPUT_CLASS}
          value={rate}
          disabled={!canEdit || isSaving}
          aria-invalid={submitted && Boolean(rateError)}
          onChange={(event) => {
            setSaved(false);
            setDraft((prev) => ({ ...prev, rate: event.target.value }));
          }}
        />
        <FieldDescription className="text-[11px] text-slate-500">
          Between 0 and 1000, up to 4 decimals.
        </FieldDescription>
        {submitted && rateError && <FieldError>{rateError}</FieldError>}
      </Field>

      <Field>
        <FieldLabel className="text-xs font-medium text-slate-700">Billing mode</FieldLabel>
        <RadioGroup
          value={mode}
          disabled={!canEdit || isSaving}
          onValueChange={(value) => {
            setSaved(false);
            setDraft((prev) => ({ ...prev, mode: value as VoiceBillingMode }));
          }}
          aria-label="Billing mode"
        >
          {MODE_OPTIONS.map((option) => (
            <div key={option.value} className="flex items-start gap-2">
              <RadioGroupItem
                id={`call-billing-mode-${option.value}`}
                value={option.value}
                className="mt-0.5"
              />
              <div>
                <Label
                  htmlFor={`call-billing-mode-${option.value}`}
                  className="text-sm font-normal"
                >
                  {option.label}
                </Label>
                <p className="text-[11px] text-slate-500">{option.hint}</p>
              </div>
            </div>
          ))}
        </RadioGroup>
      </Field>

      <Field>
        <FieldLabel htmlFor="call-billing-currency" className="text-xs font-medium text-slate-700">
          Currency
        </FieldLabel>
        <Input id="call-billing-currency" className={INPUT_CLASS} value="INR" readOnly disabled />
      </Field>

      {isZeroRate && (
        <Alert className="border-amber-200 bg-amber-50/80 text-amber-900">
          <AlertTriangle className="size-4 text-amber-600" />
          <AlertDescription className="text-xs font-medium text-amber-800">
            A rate of 0 means this partner&apos;s calls will not be charged.
          </AlertDescription>
        </Alert>
      )}

      <div
        aria-label="Example costs"
        className="rounded-md bg-stone-50 px-3 py-2 text-xs text-slate-600"
      >
        {EXAMPLE_SECONDS.map((seconds) => {
          const cost = previewCharge(rate, mode, seconds);
          return (
            <p key={seconds}>
              {seconds} s call →{" "}
              <span className="font-medium text-slate-900">{cost === null ? "—" : `₹${cost}`}</span>
            </p>
          );
        })}
      </div>

      {canEdit && (
        <div className="flex justify-end">
          <Button type="button" size="sm" disabled={!dirty || isSaving} onClick={onSave}>
            <Save className="size-3.5" />
            {isSaving ? "Saving…" : "Save call billing"}
          </Button>
        </div>
      )}
    </section>
  );
}
