import { ExternalLink } from "lucide-react";

import { Card } from "@/components/ui/card";
import { getSafeExternalUrl } from "@/lib/utils";
import type { CompetitorCardItem } from "@/types";

export function CompetitorCard({ item }: { item: CompetitorCardItem }) {
  const safeWebsite = getSafeExternalUrl(item.website);

  return (
    <Card className="p-6">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{item.industry}</p>
      <h3 className="mt-3 text-2xl font-semibold">{item.name}</h3>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <Metric label="Risk" value={item.riskLevel} />
        <Metric label="Signals" value={item.signalsCount.toString()} />
        <div className="rounded-2xl border border-white/6 bg-card/[0.03] p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Website</p>
          {safeWebsite ? (
            <a
              href={safeWebsite}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex max-w-full items-center gap-1.5 truncate text-sm font-medium text-teal-400 hover:underline"
            >
              <span className="truncate">{item.website}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          ) : (
            <p className="mt-2 truncate text-sm font-medium text-white">{item.website}</p>
          )}
        </div>
        <Metric label="Last checked" value={item.lastCheckedAt} />
      </div>
      <p className="mt-5 text-sm text-slate-300">{item.insight}</p>
    </Card>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/6 bg-card/[0.03] p-4">
      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-medium text-white">{value}</p>
    </div>
  );
}
