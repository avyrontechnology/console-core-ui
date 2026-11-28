"use client";

import type { DashboardCard } from "@/types/dashboard";

export function DashboardCards({ cards }: { cards: DashboardCard[] }) {
  if (cards.length === 0) {
    return <p className="py-8 text-center text-slate-500">No dashboard data</p>;
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.title}
          className="rounded-2xl border border-stone-200/80 bg-white/85 p-5 shadow-card backdrop-blur-md transition-all hover:bg-white hover:shadow-raised"
        >
          <p className="text-sm font-medium text-stone-500">{card.title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-stone-900">{card.count}</p>
        </div>
      ))}
    </div>
  );
}
