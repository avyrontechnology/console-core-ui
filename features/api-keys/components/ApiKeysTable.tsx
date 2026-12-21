"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ApiKey } from "@/types/api-key";
import { displayKey } from "../schema";

interface ApiKeysTableProps {
  keys: ApiKey[];
  canManage: boolean;
  onRevoke: (key: ApiKey) => void;
}

function formatExpiry(expiresAt?: number | null): string {
  return expiresAt ? new Date(expiresAt).toLocaleDateString() : "Never";
}

export function ApiKeysTable({ keys, canManage, onRevoke }: ApiKeysTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Key</TableHead>
          <TableHead>Works on</TableHead>
          <TableHead>Scopes</TableHead>
          <TableHead>Expires</TableHead>
          <TableHead>Type</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {keys.map((key) => {
          const isMirror = key.source === "engine";
          const audiences = key.audiences ?? [];
          const scopes = key.scopes ?? [];
          return (
            <TableRow key={key.id}>
              <TableCell className="font-medium">{key.description || "Untitled key"}</TableCell>
              <TableCell className="font-mono text-xs">{displayKey(key)}</TableCell>
              <TableCell>
                {audiences.length > 0 ? (
                  <span className="flex flex-wrap gap-1">
                    {audiences.map((audience) => (
                      <Badge key={audience} tone="info">
                        {audience}
                      </Badge>
                    ))}
                  </span>
                ) : (
                  <Badge tone="caution">Any (legacy)</Badge>
                )}
              </TableCell>
              <TableCell title={scopes.join(", ")}>
                {scopes.length === 0
                  ? "None"
                  : `${scopes.length} scope${scopes.length === 1 ? "" : "s"}`}
              </TableCell>
              <TableCell>{formatExpiry(key.expires_at)}</TableCell>
              <TableCell>
                {isMirror ? (
                  <Badge tone="neutral">Engine key (view only)</Badge>
                ) : (
                  <Badge tone="positive">Active</Badge>
                )}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!canManage || isMirror}
                  title={
                    isMirror
                      ? "Engine keys are revoked from the OtobaAI API Keys page"
                      : canManage
                        ? undefined
                        : "You do not have permission to revoke keys"
                  }
                  onClick={() => onRevoke(key)}
                >
                  Revoke
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
