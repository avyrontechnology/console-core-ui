"use client";

import { useMemo, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CreateKeyInput } from "@/types/api-key";
import type { Permission } from "@/types/rbac";
import {
  AUDIENCE_OPTIONS,
  EXPIRY_OPTIONS,
  createKeySchema,
  expiryToEpochMs,
  scopeMatchesAudience,
  type CreateKeyForm,
  FULL_ACCESS_SCOPE,
} from "../schema";

interface CreateKeyDialogProps {
  open: boolean;
  permissions: Permission[];
  isSaving: boolean;
  error: string | null;
  onCreate: (input: CreateKeyInput) => Promise<void>;
  onClose: () => void;
}

/** A permission belongs to a product when its slug starts with `<product>:`. */
function visibleForAudiences(permissions: Permission[], audiences: string[]): Permission[] {
  if (audiences.length === 0) return [];
  return permissions.filter(
    (permission) =>
      permission.is_active &&
      audiences.some((audience) => scopeMatchesAudience(permission.slug, audience)),
  );
}

const emptyForm: CreateKeyForm = {
  description: "",
  audiences: AUDIENCE_OPTIONS.map((option) => option.value),
  scopes: [],
  expiry: "90",
};

function toggle(list: string[], value: string, on: boolean): string[] {
  return on ? [...new Set([...list, value])] : list.filter((item) => item !== value);
}

export function CreateKeyDialog({
  open,
  permissions,
  isSaving,
  error,
  onCreate,
  onClose,
}: CreateKeyDialogProps) {
  const [form, setForm] = useState<CreateKeyForm>(emptyForm);
  // Default: one key with full access on both products. Narrowing is opt-in.
  const [fullAccess, setFullAccess] = useState(true);
  const [search, setSearch] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const available = useMemo(() => {
    const term = search.trim().toLowerCase();
    return visibleForAudiences(permissions, form.audiences).filter(
      (permission) =>
        !term ||
        permission.slug.toLowerCase().includes(term) ||
        permission.title.toLowerCase().includes(term),
    );
  }, [permissions, form.audiences, search]);

  const effective = fullAccess ? { ...form, scopes: [FULL_ACCESS_SCOPE] } : form;
  const parsed = createKeySchema.safeParse(effective);
  const issue = (field: string) =>
    parsed.success ? undefined : parsed.error.issues.find((i) => i.path[0] === field)?.message;

  const reset = () => {
    setForm(emptyForm);
    setFullAccess(true);
    setSearch("");
    setSubmitted(false);
  };

  const submit = async () => {
    setSubmitted(true);
    if (!parsed.success) return;
    await onCreate({
      description: parsed.data.description || undefined,
      audiences: parsed.data.audiences,
      scopes: parsed.data.scopes,
      expires_at: expiryToEpochMs(parsed.data.expiry),
    });
    reset();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Create API key</DialogTitle>
          <DialogDescription>
            Choose which products the key works on and exactly what it may do. A key can do nothing
            it is not granted.
          </DialogDescription>
        </DialogHeader>

        <Field>
          <FieldLabel htmlFor="key-name">Name</FieldLabel>
          <Input
            id="key-name"
            placeholder="e.g. Talko relay"
            value={form.description ?? ""}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
          {submitted && issue("description") && <FieldError>{issue("description")}</FieldError>}
        </Field>

        <Field>
          <FieldLabel>Works on</FieldLabel>
          <div className="flex gap-4">
            {AUDIENCE_OPTIONS.map((option) => (
              <div key={option.value} className="flex items-center gap-2">
                <Checkbox
                  id={`aud-${option.value}`}
                  checked={form.audiences.includes(option.value)}
                  onCheckedChange={(on) =>
                    setForm({
                      ...form,
                      audiences: toggle(form.audiences, option.value, on === true),
                      // Drop scopes of a product that was just deselected.
                      scopes: form.scopes.filter((scope) =>
                        toggle(form.audiences, option.value, on === true).some((aud) =>
                          scopeMatchesAudience(scope, aud),
                        ),
                      ),
                    })
                  }
                />
                <Label htmlFor={`aud-${option.value}`}>{option.label}</Label>
              </div>
            ))}
          </div>
          {submitted && issue("audiences") && <FieldError>{issue("audiences")}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor="key-expiry">Expires</FieldLabel>
          <Select
            value={form.expiry}
            onValueChange={(value) =>
              setForm({ ...form, expiry: value as CreateKeyForm["expiry"] })
            }
          >
            <SelectTrigger id="key-expiry">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EXPIRY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>
            Shorter is safer. You can always create a replacement key.
          </FieldDescription>
        </Field>

        <Field orientation="horizontal">
          <Checkbox
            id="full-access"
            checked={fullAccess}
            onCheckedChange={(on) => setFullAccess(on === true)}
          />
          <FieldLabel htmlFor="full-access">Full access to the selected products</FieldLabel>
        </Field>

        {!fullAccess && (
          <Field>
            <FieldLabel htmlFor="scope-search">Scopes ({form.scopes.length} selected)</FieldLabel>
            {form.audiences.length === 0 ? (
              <FieldDescription>Pick a product above to see its scopes.</FieldDescription>
            ) : (
              <>
                <Input
                  id="scope-search"
                  placeholder="Filter scopes"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <ScrollArea className="h-40 rounded-md border">
                  <div className="space-y-2 p-3">
                    {available.length === 0 && (
                      <p className="text-xs text-slate-500">No scopes match.</p>
                    )}
                    {available.map((permission) => (
                      <div key={permission.id} className="flex items-center gap-2">
                        <Checkbox
                          id={`scope-${permission.id}`}
                          checked={form.scopes.includes(permission.slug)}
                          onCheckedChange={(on) =>
                            setForm({
                              ...form,
                              scopes: toggle(form.scopes, permission.slug, on === true),
                            })
                          }
                        />
                        <Label htmlFor={`scope-${permission.id}`} className="font-mono text-xs">
                          {permission.slug}
                        </Label>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setForm({
                      ...form,
                      scopes: [...new Set([...form.scopes, ...available.map((p) => p.slug)])],
                    })
                  }
                >
                  Select all shown
                </Button>
              </>
            )}
            {submitted && issue("scopes") && <FieldError>{issue("scopes")}</FieldError>}
          </Field>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" disabled={isSaving} onClick={() => void submit()}>
            {isSaving ? "Creating…" : "Create key"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
