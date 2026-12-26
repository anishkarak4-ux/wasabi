import type {
  AlertItem,
  MonitoringEvent,
  MonitoringStatusItem,
  ReportDetailItem,
  ReportItem,
  SignalHighlight,
} from "@/types";

export interface BackendAlert {
  id: string;
  company: string;
  severity: "low" | "medium" | "high" | "critical";
  signal_type: string;
  summary: string;
  timestamp: string;
  read: boolean;
  source_urls: string[];
}

export interface BackendMonitoringTask {
  id: string;
  company: string;
  target: string;
  target_url: string;
  frequency: string;
  status: string;
  last_run_at: string | null;
}

export interface BackendSignal {
  type: string;
  severity: "low" | "medium" | "high" | "critical";
  message: string;
  confidence?: number | null;
  evidence: string[];
}

export interface BackendSearchResult {
  id: string;
  title: string;
  url: string;
  source: string;
  snippet?: string | null;
  rank?: number | null;
  domain?: string | null;
  published_at?: string | null;
}

export interface BackendSearchResponse {
  company: string;
  query: string;
  summary: string;
  signals: BackendSignal[];
  alerts: BackendAlert[];
  results: BackendSearchResult[];
  generated_at: string;
}

export interface BackendReportListItem {
  id: string;
  title: string;
  summary: string;
  signals_count: number;
  created_at: string;
}

export interface BackendReportResponse {
  id: string;
  title: string;
  company?: string | null;
  summary: string;
  signals: BackendSignal[];
  recommendations: string[];
  created_at: string;
}

export function toAlertItems(alerts: BackendAlert[]): AlertItem[] {
  return alerts.map((alert) => ({
    id: alert.id,
    company: alert.company,
    companyMark: getCompanyMark(alert.company),
    severity: alert.severity,
    timestamp: formatTimestamp(alert.timestamp),
    title: prettifySignalType(alert.signal_type),
    summary: alert.summary,
    source: alert.source_urls[0] ?? "AI Intelligence",
    category: normalizeAlertCategory(alert.signal_type),
    read: alert.read,
  }));
}

export function toMonitoringEvents(tasks: BackendMonitoringTask[]): MonitoringEvent[] {
  return tasks.map((task) => ({
    id: task.id,
    status: task.status === "active" ? "running" : task.status === "paused" ? "queued" : "completed",
    title: `Monitoring ${task.company}`,
    detail: `${task.target} checked on a ${task.frequency.replaceAll("_", " ")} cadence (${task.target_url}).`,
    time: task.last_run_at ? formatTime(task.last_run_at) : "Active",
  }));
}

export function toMonitoringStatus(
  tasks: BackendMonitoringTask[],
  alerts: BackendAlert[],
): MonitoringStatusItem[] {
  const activeTasks = tasks.filter((task) => task.status === "active");
  const activeCompanies = new Set(activeTasks.map((task) => task.company.trim().toLowerCase())).size;
  const highSeverityAlerts = alerts.filter(
    (alert) => alert.severity === "high" || alert.severity === "critical",
  ).length;

  return [
    { label: "Active jobs", value: activeTasks.length.toString() },
    { label: "Companies monitored", value: activeCompanies.toString() },
    { label: "High-priority alerts", value: highSeverityAlerts.toString() },
  ];
}

export function toSignalHighlight(
  search: BackendSearchResponse | null,
  alerts: BackendAlert[],
): SignalHighlight {
  if (search?.signals[0]) {
    return {
      title: prettifySignalType(search.signals[0].type),
      description: search.signals[0].message,
    };
  }

  if (alerts[0]) {
    return {
      title: prettifySignalType(alerts[0].signal_type),
      description: alerts[0].summary,
    };
  }

  return {
    title: "Waiting for fresh intelligence",
    description: "Run a company search to generate a new high-confidence signal.",
  };
}

export function toReportItems(reports: BackendReportListItem[]): ReportItem[] {
  return reports.map((report) => ({
    id: report.id,
    title: report.title,
    category: report.signals_count > 0 ? "Market intelligence" : "Generated brief",
    updatedAt: formatTimestamp(report.created_at),
    excerpt: report.summary,
    status: report.signals_count > 0 ? "Ready" : "Draft",
  }));
}

export function toReportDetail(report: BackendReportResponse): ReportDetailItem {
  return {
    id: report.id,
    title: report.title,
    company: report.company ?? null,
    summary: report.summary,
    signals: report.signals,
    recommendations: report.recommendations,
    createdAt: formatTimestamp(report.created_at),
  };
}

export function getCompanyMark(company: string) {
  return company
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function normalizeAlertCategory(signalType: string): AlertItem["category"] {
  const value = signalType.toLowerCase();
  if (value.includes("pricing")) return "pricing";
  if (value.includes("hiring")) return "hiring";
  if (value.includes("funding")) return "funding";
  if (value.includes("sentiment")) return "sentiment";
  return "launch";
}

export function prettifySignalType(signalType: string) {
  return signalType
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}
