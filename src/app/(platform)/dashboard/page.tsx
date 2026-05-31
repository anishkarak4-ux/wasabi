import { DashboardBriefContent } from "@/components/dashboard/dashboard-brief-content";
import { SearchBar } from "@/components/dashboard/search-bar";
import { DataStatusBanner } from "@/components/common/data-status-banner";
import {
  toAlertItems,
  getCompetitors,
  getDashboard,
  getAlerts,
  getSettledValue,
  toFocusedCompany,
  toSearchSuggestions,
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
  const alertItems = toAlertItems(rawAlerts);
  const focusedCompany = toFocusedCompany(dashboard.focus_company);
  const companyAlerts = focusedCompany
    ? alertItems.filter((alert) => alert.company.toLowerCase() === focusedCompany.name.toLowerCase())
    : alertItems;
  const backendDegraded =
    dashboardResult.status === "rejected" ||
    competitorsResult.status === "rejected" ||
    alertsResult.status === "rejected";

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

      <DashboardBriefContent initialCompany={focusedCompany} initialAlerts={companyAlerts} />
    </div>
  );
}
