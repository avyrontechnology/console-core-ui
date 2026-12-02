"use client";

import { Badge, type Tone } from "@/components/ui/badge";
import type { Column } from "@/components/ui/DataTable";
import { DataTable } from "@/components/ui/DataTable";
import type { AuditLog } from "@/types/audit-log";

const ACTION_TONES: Record<string, Tone> = {
  CREATE: "positive",
  UPDATE: "caution",
  DELETE: "critical",
  DENY: "critical",
  GRANT: "info",
  REVOKE: "info",
};

function actionTone(action: string): Tone {
  return ACTION_TONES[action.toUpperCase()] ?? "neutral";
}

function formatTime(epochMs?: number | null): string {
  if (!epochMs) return "—";
  return new Date(epochMs).toLocaleString();
}

const auditLogColumns: Column<AuditLog>[] = [
  {
    key: "created_at",
    header: "Time",
    cellClassName: "whitespace-nowrap",
    render: (log) => formatTime(log.created_at),
  },
  {
    key: "action",
    header: "Action",
    render: (log) => <Badge tone={actionTone(log.action)}>{log.action}</Badge>,
  },
  { key: "resource", header: "Resource" },
  {
    key: "resource_id",
    header: "Resource ID",
    cellClassName: "max-w-xs truncate font-mono text-xs",
    render: (log) => log.resource_id ?? "—",
  },
  {
    key: "details",
    header: "Details",
    cellClassName: "max-w-md truncate whitespace-normal",
    render: (log) => log.details ?? "—",
  },
];

export function AuditLogTable({ logs }: { logs: AuditLog[] }) {
  return <DataTable columns={auditLogColumns} rows={logs} emptyText="No audit logs found" />;
}
