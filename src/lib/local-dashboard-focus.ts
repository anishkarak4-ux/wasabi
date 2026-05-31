import type { AlertItem, DashboardFocusCompany, Severity } from "@/types";
import { type BackendSearchResponse, toAlertItems } from "@/lib/backend-client";

const STORAGE_KEY = "wasabi-dashboard-focus";
const severityRank: Record<Severity, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};

export interface LocalDashboardFocusState {
  company: DashboardFocusCompany;
  alerts: AlertItem[];
  savedAt: string;
}

export function saveLocalDashboardFocus(search: BackendSearchResponse) {
  if (typeof window === "undefined") {
    return;
  }

  const alerts = toAlertItems(search.alerts);
  const payload: LocalDashboardFocusState = {
    company: {
      id: `local-${slugify(search.company)}`,
      name: search.company,
      industry: "Search briefing",
      website: search.results[0]?.url ?? "#",
      riskLevel: getHighestSeverity(search),
      signalsCount: search.signals.length,
      lastCheckedAt: formatTimestamp(search.generated_at),
      summary: search.summary,
      keyFindings: getKeyFindings(search),
      signals: search.signals,
      sourceUrls: search.results.map((item) => item.url),
      topAlerts: alerts,
      evidence: search.results.map((item) => ({
        title: item.title,
        url: item.url,
        snippet: item.snippet,
        domain: item.domain,
        publishedAt: item.published_at,
      })),
    },
    alerts,
    savedAt: search.generated_at,
  };

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export function readLocalDashboardFocus(): LocalDashboardFocusState | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as LocalDashboardFocusState;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

function getHighestSeverity(search: BackendSearchResponse): Severity {
  const severities = [...search.alerts.map((alert) => alert.severity), ...search.signals.map((signal) => signal.severity)];
  const highest = severities.reduce<Severity>(
    (current, severity) => (severityRank[severity] > severityRank[current] ? severity : current),
    "low",
  );

  return highest;
}

function getKeyFindings(search: BackendSearchResponse) {
  const findings = search.signals.map((signal) => signal.message).filter(Boolean);
  if (findings.length > 0) {
    return findings.slice(0, 4);
  }

  return search.results
    .map((item) => item.snippet ?? item.title)
    .filter((value): value is string => Boolean(value))
    .slice(0, 4);
}

function formatTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
