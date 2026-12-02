"use client";

import type { Column } from "@/components/ui/DataTable";
import { DataTable } from "@/components/ui/DataTable";
import type { Wallet, WalletTransaction } from "@/types/wallet";

export function WalletOverview({ wallet }: { wallet: Wallet }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-2xl border border-stone-200/80 bg-white/85 p-4 shadow-card backdrop-blur-md">
        <p className="text-sm text-slate-500">Balance</p>
        <p className="mt-1 text-2xl font-semibold">
          {wallet.balance} {wallet.currency}
        </p>
      </div>
      <div className="rounded-2xl border border-stone-200/80 bg-white/85 p-4 shadow-card backdrop-blur-md">
        <p className="text-sm text-slate-500">Frozen</p>
        <p className="mt-1 text-2xl font-semibold">{wallet.frozen_balance}</p>
      </div>
      <div className="rounded-2xl border border-stone-200/80 bg-white/85 p-4 shadow-card backdrop-blur-md">
        <p className="text-sm text-slate-500">Available</p>
        <p className="mt-1 text-2xl font-semibold">
          {Number(wallet.balance) - Number(wallet.frozen_balance)} {wallet.currency}
        </p>
      </div>
    </div>
  );
}

const transactionColumns: Column<WalletTransaction>[] = [
  {
    key: "created_at",
    header: "Date",
    render: (t) => new Date(t.created_at).toLocaleString(),
  },
  { key: "service_name", header: "Service" },
  { key: "transaction_type", header: "Type" },
  { key: "amount", header: "Amount" },
  { key: "remaining_balance", header: "Balance" },
  { key: "status", header: "Status" },
];

export function WalletTransactionTable({ transactions }: { transactions: WalletTransaction[] }) {
  return (
    <DataTable
      columns={transactionColumns}
      rows={transactions}
      emptyText="No transactions found"
      heightClassName="h-[320px] sm:h-[360px] lg:h-[calc(100vh-26rem)] lg:min-h-[320px] lg:max-h-[480px]"
    />
  );
}
