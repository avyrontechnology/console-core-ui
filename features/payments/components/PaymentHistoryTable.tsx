"use client";

import type { Column } from "@/components/ui/DataTable";
import { DataTable } from "@/components/ui/DataTable";

function cell(value: unknown): string {
  if (value == null) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function PaymentHistoryTable({ rows }: { rows: Array<Record<string, unknown>> }) {
  const sample = rows[0] ?? {};
  const columns = ["id", "status", "amount", "currency", "gateway"].filter(
    (c) => c in sample || rows.some((r) => c in r),
  );
  const cols = columns.length > 0 ? columns : Object.keys(sample).slice(0, 5);

  const tableColumns: Column<Record<string, unknown>>[] = cols.map((colKey) => ({
    key: colKey,
    header: colKey,
    render: (row) => cell(row[colKey]),
  }));

  return (
    <DataTable
      columns={tableColumns}
      rows={rows}
      getRowKey={(row, i) => String(row["id"] ?? i)}
      emptyText="No payments found"
    />
  );
}
