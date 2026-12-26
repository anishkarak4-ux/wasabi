"use client";

import { ExternalLink } from "lucide-react";

import { Card } from "@/components/ui/card";
import { getSafeExternalUrl } from "@/lib/utils";
import type { DashboardFocusCompany } from "@/types";

export function FocusCompanyPanel({ company }: { company: DashboardFocusCompany }) {
  const safeWebsite = getSafeExternalUrl(company.website);

  return (
    <Card className="border-white/8 p-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Focused Company</p>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-3xl font-semibold text-white">{company.name}</h2>
            <span className="rounded-full border border-white/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
              {company.riskLevel} risk
            </span>
            <span className="rounded-full border border-white/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
              {company.signalsCount} signals
            </span>
          </div>
          <p className="max-w-2xl text-sm leading-7 text-slate-300">{company.summary}</p>
        </div>

        {safeWebsite ? (
          <a
            href={safeWebsite}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:border-teal-400/40 hover:text-white"
          >
            Visit source
            <ExternalLink className="h-4 w-4" />
          </a>
        ) : null}
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <Metric label="Last checked" value={company.lastCheckedAt} />
        <Metric label="Top signal" value={company.topAlerts[0]?.title ?? "No active signal"} />
        <Metric label="Primary source" value={company.evidence[0]?.domain ?? company.website} />
      </div>

      {company.keyFindings.length ? (
        <div className="mt-6 rounded-2xl border border-white/8 bg-white/[0.02] p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">Key findings</p>
          <div className="mt-4 space-y-3">
            {company.keyFindings.map((finding, index) => (
              <div key={`${finding}-${index}`} className="flex items-start gap-3">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-teal-400" />
                <p className="text-sm leading-6 text-slate-300">{finding}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Card>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/[0.02] px-4 py-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm leading-6 text-white">{value}</p>
    </div>
  );
}
