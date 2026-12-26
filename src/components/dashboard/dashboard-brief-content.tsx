"use client";

import { useEffect, useMemo, useState } from "react";

import { AlertsFeed } from "@/components/dashboard/alerts-feed";
import { FocusCompanyPanel } from "@/components/dashboard/focus-company-panel";
import { IntelligencePanel } from "@/components/dashboard/intelligence-panel";
import { TrendCharts } from "@/components/dashboard/trend-chart";
import { Card } from "@/components/ui/card";
import { readLocalDashboardFocus, type LocalDashboardFocusState } from "@/lib/local-dashboard-focus";
import { buildTrendChartsData } from "@/lib/trend-data";
import { getSafeExternalUrl } from "@/lib/utils";
import type { AlertItem, DashboardFocusCompany } from "@/types";

export function DashboardBriefContent({
  initialCompany,
  initialAlerts,
}: {
  initialCompany: DashboardFocusCompany | null;
  initialAlerts: AlertItem[];
}) {
  const [localFocus, setLocalFocus] = useState<LocalDashboardFocusState | null>(null);

  useEffect(() => {
    if (initialCompany) {
      setLocalFocus(null);
      return;
    }

    setLocalFocus(readLocalDashboardFocus());
  }, [initialCompany]);

  const focusedCompany = initialCompany ?? localFocus?.company ?? null;
  const companyAlerts = initialCompany ? initialAlerts : localFocus?.alerts ?? [];
  const insights = useMemo(
    () =>
      focusedCompany
        ? [focusedCompany.summary, ...focusedCompany.keyFindings]
        : ["Search and pin a company to turn the dashboard into a detailed intelligence brief."],
    [focusedCompany],
  );
  const usingLocalFallback = !initialCompany && Boolean(localFocus);

  return (
    <div className="space-y-8">
      {usingLocalFallback ? (
        <Card className="border-amber-400/20 bg-amber-500/[0.06] p-4">
          <p className="text-sm leading-6 text-amber-100">
            Showing locally cached briefing because the server does not currently have a pinned company in memory.
          </p>
        </Card>
      ) : null}

      {focusedCompany ? (
        <>
          <FocusCompanyPanel company={focusedCompany} />

          <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
            <IntelligencePanel title={`${focusedCompany.name} insight`} paragraphs={insights} />
            <Card className="border-white/8 p-6">
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Evidence</p>
                <h2 className="text-2xl font-semibold text-white">What the search results actually show</h2>
                <p className="max-w-xl text-sm leading-6 text-slate-400">
                  These are the underlying sources the brief is drawing from, not a generic dashboard summary.
                </p>
              </div>

              <div className="mt-6 space-y-4">
                {focusedCompany.evidence.length ? (
                  focusedCompany.evidence.map((item, index) => {
                    const href = getSafeExternalUrl(item.url);
                    const inner = (
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-white">{item.title}</p>
                          <p className="mt-2 text-sm leading-6 text-slate-400">
                            {item.snippet || item.domain || item.url}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-slate-500">
                          {item.domain || "Source"}
                        </span>
                      </div>
                    );

                    return href ? (
                      <a
                        key={`${item.url}-${index}`}
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-2xl border border-white/8 bg-white/[0.02] p-4 transition hover:border-white/15"
                      >
                        {inner}
                      </a>
                    ) : (
                      <div
                        key={`${item.title}-${index}`}
                        className="block rounded-2xl border border-white/8 bg-white/[0.02] p-4"
                      >
                        {inner}
                      </div>
                    );
                  })
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-4">
                    <p className="text-sm leading-6 text-slate-400">No source evidence is pinned yet. Search a company first.</p>
                  </div>
                )}
              </div>
            </Card>
          </div>

          <TrendCharts chartSeries={buildTrendChartsData(companyAlerts)} />
        </>
      ) : (
        <Card className="border-dashed border-white/10 p-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">No company pinned</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Search a company and add it to the dashboard</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
            Once a company is pinned, this page turns into a source-backed briefing with findings, evidence, and the
            alerts that matter for that company.
          </p>
        </Card>
      )}

      <AlertsFeed items={companyAlerts} />
    </div>
  );
}
