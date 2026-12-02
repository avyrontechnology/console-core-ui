"use client";

import type { Column } from "@/components/ui/DataTable";
import { DataTable } from "@/components/ui/DataTable";
import type { OrderHistoryItem } from "@/types/order";

function formatDate(ms?: number | null): string {
  if (!ms) return "—";
  return new Date(ms).toLocaleDateString();
}

const orderColumns: Column<OrderHistoryItem>[] = [
  {
    key: "partner_name",
    header: "Partner",
    render: (o) => o.partner_name ?? o.partner_id ?? "—",
  },
  {
    key: "plan_name",
    header: "Plan",
    render: (o) => o.plan_name ?? "—",
  },
  {
    key: "total_price",
    header: "Amount",
    render: (o) => `${o.total_price} ${o.order_currency}`,
  },
  { key: "order_status", header: "Status" },
  { key: "order_type", header: "Type" },
  {
    key: "is_manually_created",
    header: "Manual",
    render: (o) => (o.is_manually_created ? "Yes" : "No"),
  },
  {
    key: "entitlement",
    header: "Entitlement",
    render: (o) =>
      `${formatDate(o.entitlement_start_date)} → ${formatDate(o.entitlement_end_date)}`,
  },
];

export function OrderHistoryTable({ orders }: { orders: OrderHistoryItem[] }) {
  return (
    <DataTable
      columns={orderColumns}
      rows={orders}
      getRowKey={(o) => o.order_id}
      emptyText="No orders found"
    />
  );
}
