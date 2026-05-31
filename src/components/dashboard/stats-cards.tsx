"use client";

import { BellRing, BrainCircuit, Building2, Radar } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { MetricCardViewModel } from "@/types";
import { cn } from "@/lib/utils";

const statIconMap = {
  alerts: BellRing,
  companies: Building2,
  signals: Radar,
  reports: BrainCircuit,
};

export function StatsCards({ cards, className }: { cards: MetricCardViewModel[]; className?: string }) {
  return (
    <div className={cn("grid gap-4", className)}>
      {cards.map((card) => {
        const Icon = statIconMap[card.iconKey];
        return (
          <Card key={card.label} className="border-white/8 p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">{card.label}</p>
                <p className="mt-3 text-4xl font-semibold leading-none text-white">{card.value}</p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-3 text-slate-400">
                <Icon className="h-4 w-4" />
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

