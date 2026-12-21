"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { ApiKey } from "@/types/api-key";

interface RevokeKeyDialogProps {
  target: ApiKey | null;
  isSaving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function RevokeKeyDialog({ target, isSaving, onConfirm, onCancel }: RevokeKeyDialogProps) {
  return (
    <AlertDialog open={target !== null} onOpenChange={(open) => !open && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Revoke this key?</AlertDialogTitle>
          <AlertDialogDescription>
            {target?.description || "This key"} stops working on its very next request, everywhere.
            This cannot be undone; anything still using it will start failing.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep key</AlertDialogCancel>
          <AlertDialogAction disabled={isSaving} onClick={onConfirm}>
            {isSaving ? "Revoking…" : "Revoke key"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
