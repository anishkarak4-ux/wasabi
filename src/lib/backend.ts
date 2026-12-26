import "server-only";

import {
  Activity,
  BellRing,
  BrainCircuit,
  Building2,
  Radar,
} from "lucide-react";

import type {
  CompetitorCardItem,
  ComparisonRow,
  DashboardFocusCompany,
  MetricCardViewModel,
  SearchSuggestion,
  TimelineEvent,
  TrendChartsData,
} from "@/types";
import {
  type BackendAlert,
  type BackendMonitoringTask,
  type BackendReportListItem,
  type BackendReportResponse,
  type BackendSearchResponse,
  type BackendSearchResult,
  type BackendSignal,
  formatTime,
  formatTimestamp,
  normalizeAlertCategory,
  toAlertItems,
  toMonitoringEvents,
  toMonitoringStatus,
  toReportDetail,
  toReportItems,
  toSignalHighlight,
} from "@/lib/mappers";

export {
  toAlertItems,
  toMonitoringEvents,
  toMonitoringStatus,
  toReportDetail,
  toReportItems,
  toSignalHighlight,
  type BackendSearchResponse,
};

const BACKEND_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://127.0.0.1:8000";
const SERVER_FETCH_TIMEOUT_MS = 4000;

interface BackendDashboardStats {
  monitored_companies: number;
  active_alerts: number;
  signals_detected: number;
  reports_generated: number;
}

interface BackendDashboardActivity {
  id: string;
  message: string;
  created_at: string;
}

interface BackendDashboardResponse {
  stats: BackendDashboardStats;
  recent_signals: BackendAlert[];
  recent_activity: BackendDashboardActivity[];
  focus_company?: BackendFocusedCompany | null;
}

interface BackendCompetitor {
  id: string;
  name: string;
  industry: string;
  website: string;
  risk_level: "low" | "medium" | "high" | "critical";
  signals_count: number;
  last_checked_at: string | null;
}

interface BackendFocusedCompany {
  id: string;
  name: string;
  industry: string;
  website: string;
  risk_level: "low" | "medium" | "high" | "critical";
  signals_count: number;
  last_checked_at: string | null;
  summary: string;
  key_findings: string[];
  signals: BackendSignal[];
  source_urls: string[];
  top_alerts: BackendAlert[];
  evidence: BackendSearchResult[];
}

async function fetchBackend<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const abortExternal = () => controller.abort(init?.signal?.reason);
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error(`Backend request timed out after ${SERVER_FETCH_TIMEOUT_MS}ms.`));
  }, SERVER_FETCH_TIMEOUT_MS);

  if (init?.signal) {
    if (init.signal.aborted) {
      controller.abort(init.signal.reason);
    } else {
      init.signal.addEventListener("abort", abortExternal, { once: true });
    }
  }

  try {
    const response = await fetch(`${BACKEND_BASE_URL}${path}`, {
      ...init,
      cache: "no-store",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Backend request failed for ${path}: ${response.status} ${body}`);
    }

    return response.json() as Promise<T>;
  } catch (error) {
    if (timedOut) {
      throw new Error(`Backend request timed out for ${path}.`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    init?.signal?.removeEventListener("abort", abortExternal);
  }
}

export async function getDashboard() {
  return fetchBackend<BackendDashboardResponse>("/api/dashboard");
}

export async function getAlerts(refresh = false) {
  return fetchBackend<BackendAlert[]>(`/api/alerts?refresh=${refresh ? "true" : "false"}`);
}

export async function getCompetitors() {
  return fetchBackend<BackendCompetitor[]>("/api/competitors");
}

export async function getMonitoringTasks() {
  return fetchBackend<BackendMonitoringTask[]>("/api/monitoring");
}

export async function getReports() {
  return fetchBackend<BackendReportListItem[]>("/api/reports");
}

export async function getReportDetail(reportId: string) {
  return fetchBackend<BackendReportResponse>(`/api/reports/${encodeURIComponent(reportId)}`);
}

export async function searchIntelligence(query: string, company?: string, init?: RequestInit) {
  return fetchBackend<BackendSearchResponse>("/api/search", {
    ...init,
    method: "POST",
    body: JSON.stringify({
      query,
      company: company || query,
      max_results: 5,
    }),
  });
}

export function getSettledValue<T>(result: PromiseSettledResult<T>, fallback: T): T {
  return result.status === "fulfilled" ? result.value : fallback;
}

export function toMetricCards(stats: BackendDashboardStats): MetricCardViewModel[] {
  return [
    {
      label: "Active Alerts",
      value: stats.active_alerts.toString(),
      trend: `+${Math.max(1, Math.round(stats.active_alerts / 3))}%`,
      trendUp: true,
      iconKey: "alerts",
      points: buildTrendSeries(stats.active_alerts),
    },
    {
      label: "Companies Monitored",
      value: stats.monitored_companies.toString(),
      trend: `+${Math.max(1, Math.round(stats.monitored_companies / 4))}%`,
      trendUp: true,
      iconKey: "companies",
      points: buildTrendSeries(stats.monitored_companies),
    },
    {
      label: "Signals Detected",
      value: stats.signals_detected.toString(),
      trend: `+${Math.max(1, Math.round(stats.signals_detected / 5))}%`,
      trendUp: true,
      iconKey: "signals",
      points: buildTrendSeries(stats.signals_detected),
    },
    {
      label: "Reports Generated",
      value: stats.reports_generated.toString(),
      trend: `+${Math.max(1, Math.round(Math.max(stats.reports_generated, 1) / 2))}%`,
      trendUp: true,
      iconKey: "reports",
      points: buildTrendSeries(stats.reports_generated || 1),
    },
  ];
}

export function toTimelineEvents(activities: BackendDashboardActivity[]): TimelineEvent[] {
  return activities.map((activity) => ({
    time: formatTime(activity.created_at),
    title: activity.message.split(".")[0] ?? activity.message,
    detail: activity.message,
  }));
}

export function toCompetitorCards(competitors: BackendCompetitor[]): CompetitorCardItem[] {
  return competitors.map((competitor) => ({
    id: competitor.id,
    name: competitor.name,
    industry: competitor.industry,
    website: competitor.website,
    riskLevel: competitor.risk_level,
    signalsCount: competitor.signals_count,
    lastCheckedAt: competitor.last_checked_at ? formatTimestamp(competitor.last_checked_at) : "Pending",
    insight: `${competitor.name} is being monitored in ${competitor.industry} with ${competitor.signals_count} tracked signals.`,
  }));
}

export function toComparisonRows(competitors: BackendCompetitor[], alerts: BackendAlert[]): ComparisonRow[] {
  return competitors.map((competitor) => {
    const companyAlerts = alerts.filter(
      (alert) => alert.company.toLowerCase() === competitor.name.toLowerCase(),
    );
    const pricingAlerts = companyAlerts.filter((alert) => alert.signal_type.includes("pricing")).length;
    const hiringAlerts = companyAlerts.filter((alert) => alert.signal_type.includes("hiring")).length;

    return {
      company: competitor.name,
      pricing: pricingAlerts > 0 ? `${pricingAlerts} pricing signals` : "No pricing signal",
      hiring: hiringAlerts > 0 ? `${hiringAlerts} hiring signals` : "No hiring signal",
      risk: competitor.risk_level,
      launches: `${companyAlerts.length} total alerts`,
    };
  });
}

export function toHiringSignals(alerts: BackendAlert[]): string[] {
  return alerts
    .filter((alert) => alert.signal_type.includes("hiring"))
    .map((alert) => `${alert.company}: ${alert.summary}`);
}

export function toSearchSuggestions(competitors: BackendCompetitor[]): SearchSuggestion[] {
  return competitors.map((competitor) => ({
    name: competitor.name,
    category: competitor.industry,
  }));
}

export function toIntelligencePanel(reports: BackendReportListItem[], dashboard: BackendDashboardResponse) {
  const leadReport = reports[0];
  if (leadReport) {
    return {
      title: leadReport.title,
      paragraphs: [
        leadReport.summary,
        `The platform is currently tracking ${dashboard.stats.monitored_companies} companies and ${dashboard.stats.active_alerts} active alerts.`,
      ],
    };
  }

  const summaries = dashboard.recent_signals.slice(0, 2).map((alert) => alert.summary);
  return {
    title: "Autonomous briefing",
    paragraphs:
      summaries.length > 0
        ? summaries
        : ["No report has been generated yet. Run a search to create the first intelligence brief."],
  };
}

export function toFocusedCompany(
  focusCompany: BackendFocusedCompany | null | undefined,
): DashboardFocusCompany | null {
  if (!focusCompany) {
    return null;
  }

  return {
    id: focusCompany.id,
    name: focusCompany.name,
    industry: focusCompany.industry,
    website: focusCompany.website,
    riskLevel: focusCompany.risk_level,
    signalsCount: focusCompany.signals_count,
    lastCheckedAt: focusCompany.last_checked_at ? formatTimestamp(focusCompany.last_checked_at) : "Pending",
    summary: focusCompany.summary,
    keyFindings: focusCompany.key_findings,
    signals: focusCompany.signals,
    sourceUrls: focusCompany.source_urls,
    topAlerts: toAlertItems(focusCompany.top_alerts),
    evidence: focusCompany.evidence.map((item) => ({
      title: item.title,
      url: item.url,
      snippet: item.snippet,
      domain: item.domain,
      publishedAt: item.published_at,
    })),
  };
}

export function toTrendChartsData(alerts: BackendAlert[], _competitors: BackendCompetitor[]): TrendChartsData {
  const categoryBuckets = [
    { key: "pricing", label: "Pricing" },
    { key: "hiring", label: "Hiring" },
    { key: "funding", label: "Funding" },
    { key: "sentiment", label: "Sentiment" },
    { key: "launch", label: "Launch" },
  ];
  const severityBuckets = [
    { key: "critical", label: "Critical", color: "#f43f5e" },
    { key: "high", label: "High", color: "#fb923c" },
    { key: "medium", label: "Medium", color: "#14b8a6" },
    { key: "low", label: "Low", color: "#64748b" },
  ];

  const categories = categoryBuckets.map((bucket) => ({
    name: bucket.label,
    value: alerts.filter((alert) => normalizeAlertCategory(alert.signal_type) === bucket.key).length,
  }));

  const severities = severityBuckets.map((bucket) => ({
    name: bucket.label,
    value: alerts.filter((alert) => alert.severity === bucket.key).length,
    color: bucket.color,
  }));

  const totalSignals = categories.reduce((sum, item) => sum + item.value, 0);
  const dominantCategory = categories.reduce<{ name: string; value: number } | null>(
    (current, item) => {
      if (!current || item.value > current.value) {
        return item;
      }
      return current;
    },
    null,
  );
  const highPrioritySignals = severities
    .filter((item) => item.name === "Critical" || item.name === "High")
    .reduce((sum, item) => sum + item.value, 0);

  return {
    categories,
    severities,
    totalSignals,
    dominantCategory: dominantCategory && dominantCategory.value > 0 ? dominantCategory.name : null,
    highPrioritySignals,
  };
}

export function toLandingStats(dashboard: BackendDashboardResponse) {
  return [
    { label: "Signals detected", value: dashboard.stats.signals_detected.toString() },
    { label: "Companies monitored", value: dashboard.stats.monitored_companies.toString() },
    { label: "Reports generated", value: dashboard.stats.reports_generated.toString() },
  ];
}

export function toShowcaseMetrics(
  dashboard: BackendDashboardResponse,
  monitoringTasks: BackendMonitoringTask[],
) {
  return [
    { label: "Autonomous crawlers active", value: monitoringTasks.length.toString() },
    { label: "Intelligence summaries live", value: dashboard.stats.active_alerts.toString() },
    { label: "Reports generated", value: dashboard.stats.reports_generated.toString() },
  ];
}

export const statIconMap = {
  alerts: BellRing,
  companies: Building2,
  signals: Radar,
  reports: BrainCircuit,
};

export const showcaseIconMap = {
  monitoring: Activity,
};

function buildTrendSeries(seed: number) {
  const baseline = Math.max(seed, 1);
  return [0.64, 0.72, 0.68, 0.78, 0.82, 0.88, 0.91, 1].map((multiplier) =>
    Math.max(1, Math.round(baseline * multiplier)),
  );
}
