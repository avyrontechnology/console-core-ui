"use client";

import { useState } from "react";
import { AlertTriangle, Check, Copy } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface NewKeyDialogProps {
  /** The raw secret, available only in the create response. Null = dialog closed. */
  secret: string | null;
  onClose: () => void;
}

/** Shows a freshly created key exactly once; the secret is never stored or shown again. */
export function NewKeyDialog({ secret, onClose }: NewKeyDialogProps) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!secret) return;
    await navigator.clipboard.writeText(secret);
    setCopied(true);
  };

  return (
    <Dialog
      open={secret !== null}
      onOpenChange={(open) => {
        if (!open) {
          setCopied(false);
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Copy your new API key</DialogTitle>
          <DialogDescription>This is the only time the full key is shown.</DialogDescription>
        </DialogHeader>
        <Alert>
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertDescription>
            Store it somewhere safe now. If it is lost, create a new key and revoke this one.
          </AlertDescription>
        </Alert>
        <div className="flex gap-2">
          <Input
            readOnly
            value={secret ?? ""}
            aria-label="New API key"
            className="font-mono text-xs"
          />
          <Button type="button" variant="outline" onClick={() => void copy()}>
            {copied ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <DialogFooter>
          <Button type="button" onClick={onClose}>
            I have saved it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
