"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card } from "@/components/ui/card";
import type { TrendChartsData } from "@/types";

export function TrendCharts({ chartSeries }: { chartSeries: TrendChartsData }) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <ChartCard
        eyebrow="Signal Themes"
        title="Where signals are coming from"
        note={
          chartSeries.totalSignals > 0
            ? `${chartSeries.dominantCategory ?? "No theme"} is the strongest theme in the current briefing.`
            : "Run a search to populate signal categories."
        }
      >
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartSeries.categories} layout="vertical" margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
            <CartesianGrid stroke="#162233" strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" stroke="#64748b" tickLine={false} axisLine={false} allowDecimals={false} />
            <YAxis
              type="category"
              dataKey="name"
              stroke="#94a3b8"
              tickLine={false}
              axisLine={false}
              width={70}
              tick={{ fontSize: 12 }}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.03)" }}
              contentStyle={{ background: "#090c10", border: "1px solid #1f2937", borderRadius: 14, color: "#f8fafc" }}
            />
            <Bar dataKey="value" radius={[0, 10, 10, 0]} fill="#14b8a6" maxBarSize={24} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        eyebrow="Priority Mix"
        title="How urgent the current signal set is"
        note={
          chartSeries.highPrioritySignals > 0
            ? `${chartSeries.highPrioritySignals} high-priority signals need attention right now.`
            : "No high-priority signals are active right now."
        }
      >
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartSeries.severities} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid stroke="#162233" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" stroke="#94a3b8" tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
            <YAxis stroke="#64748b" tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.03)" }}
              contentStyle={{ background: "#090c10", border: "1px solid #1f2937", borderRadius: 14, color: "#f8fafc" }}
            />
            <Bar dataKey="value" radius={[10, 10, 0, 0]} maxBarSize={48}>
              {chartSeries.severities.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

function ChartCard({
  eyebrow,
  title,
  note,
  children,
}: {
  eyebrow: string;
  title: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="border-white/8 p-6">
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">{eyebrow}</p>
        <h3 className="text-xl font-semibold text-white">{title}</h3>
        <p className="max-w-xl text-sm leading-6 text-slate-400">{note}</p>
      </div>
      <div className="mt-6">{children}</div>
    </Card>
  );
}
