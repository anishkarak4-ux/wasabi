import { AlertsFeed } from "@/components/dashboard/alerts-feed";
import { FocusCompanyPanel } from "@/components/dashboard/focus-company-panel";
import { IntelligencePanel } from "@/components/dashboard/intelligence-panel";
import { SearchBar } from "@/components/dashboard/search-bar";
import { TrendCharts } from "@/components/dashboard/trend-chart";
import { DataStatusBanner } from "@/components/common/data-status-banner";
import { Card } from "@/components/ui/card";
import {
  getCompetitors,
  getDashboard,
  getAlerts,
  getSettledValue,
  toFocusedCompany,
  toSearchSuggestions,
  toTrendChartsData,
} from "@/lib/backend";

export default async function DashboardPage() {
  const [dashboardResult, competitorsResult, alertsResult] = await Promise.allSettled([
    getDashboard(),
    getCompetitors(),
    getAlerts(),
  ]);

  const dashboard = getSettledValue(dashboardResult, {
    stats: {
      monitored_companies: 0,
      active_alerts: 0,
      signals_detected: 0,
      reports_generated: 0,
    },
    recent_signals: [],
    recent_activity: [],
    focus_company: null,
  });
  const rawCompetitors = getSettledValue(competitorsResult, []);
  const rawAlerts = getSettledValue(alertsResult, []);
  const focusedCompany = toFocusedCompany(dashboard.focus_company);
  const companyAlerts = focusedCompany
    ? rawAlerts.filter((alert) => alert.company.toLowerCase() === focusedCompany.name.toLowerCase())
    : rawAlerts;
  const backendDegraded =
    dashboardResult.status === "rejected" ||
    competitorsResult.status === "rejected" ||
    alertsResult.status === "rejected";

  const insights = focusedCompany
    ? [
        focusedCompany.summary,
        ...focusedCompany.keyFindings,
      ]
    : [
        "Search and pin a company to turn the dashboard into a detailed intelligence brief.",
      ];

  return (
    <div className="space-y-8 pb-16">
      {backendDegraded ? (
        <DataStatusBanner message="Platform metrics are currently indexed from cache. Real-time syncing is active." />
      ) : null}

      <div className="space-y-4">
        <div className="space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Company Intelligence</p>
          <h1 className="text-4xl font-semibold tracking-tight text-white">
            {focusedCompany ? `${focusedCompany.name} briefing` : "Search to open a company briefing"}
          </h1>
          <p className="max-w-2xl text-sm leading-7 text-slate-400">
            Detailed signals, supporting evidence, and why the change matters for the company you are tracking.
          </p>
        </div>

        <div className="max-w-xl">
          <SearchBar suggestions={toSearchSuggestions(rawCompetitors)} />
        </div>
      </div>

      {focusedCompany ? <FocusCompanyPanel company={focusedCompany} /> : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <IntelligencePanel title={focusedCompany ? `${focusedCompany.name} insight` : "Executive insight"} paragraphs={insights} />
        <Card className="border-white/8 p-6">
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Evidence</p>
            <h2 className="text-2xl font-semibold text-white">What the search results actually show</h2>
            <p className="max-w-xl text-sm leading-6 text-slate-400">
              These are the underlying sources the brief is drawing from, not a generic dashboard summary.
            </p>
          </div>

          <div className="mt-6 space-y-4">
            {focusedCompany?.evidence?.length ? (
              focusedCompany.evidence.map((item) => (
                <a
                  key={item.url}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-2xl border border-white/8 bg-white/[0.02] p-4 transition hover:border-white/15"
                >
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
                </a>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-4">
                <p className="text-sm leading-6 text-slate-400">No source evidence is pinned yet. Search a company first.</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <TrendCharts chartSeries={toTrendChartsData(companyAlerts, rawCompetitors)} />

      <AlertsFeed />
    </div>
  );
}
