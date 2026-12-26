"use client";

import type { ReportItem } from "@/types";
import { Card } from "@/components/ui/card";

export function ReportCard({
  report,
  selected = false,
  onSelect,
}: {
  report: ReportItem;
  selected?: boolean;
  onSelect?: (reportId: string) => void;
}) {
  return (
    <Card
      onClick={onSelect ? () => onSelect(report.id) : undefined}
      className={`p-6 transition ${
        onSelect ? "cursor-pointer hover:border-teal-500/40" : ""
      } ${selected ? "border-teal-500/60 bg-teal-900/10" : ""}`}
    >
      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">{report.category}</p>
      <h3 className="mt-3 text-xl font-semibold">{report.title}</h3>
      <p className="mt-3 text-sm text-slate-300">{report.excerpt}</p>
      <div className="mt-5 flex items-center justify-between text-sm">
        <span className="text-slate-400">{report.updatedAt}</span>
        <span className="text-cyan-100">{report.status}</span>
      </div>
    </Card>
  );
}
