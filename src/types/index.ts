import { LucideIcon } from "lucide-react";

export type Severity = "low" | "medium" | "high" | "critical";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
}

export interface MetricCard {
  label: string;
  value: string;
  trend: string;
  trendUp: boolean;
  icon: LucideIcon;
  points: number[];
}

export interface MetricCardViewModel {
  label: string;
  value: string;
  trend: string;
  trendUp: boolean;
  iconKey: "alerts" | "companies" | "signals" | "reports";
  points: number[];
}

export interface AlertItem {
  id: string;
  company: string;
  companyMark: string;
  severity: Severity;
  timestamp: string;
  title: string;
  summary: string;
  source: string;
  category: "pricing" | "hiring" | "sentiment" | "funding" | "launch";
  read?: boolean;
}

export interface MonitoringEvent {
  id: string;
  status: "running" | "completed" | "signal" | "queued";
  title: string;
  detail: string;
  time: string;
}

export interface MonitoringStatusItem {
  label: string;
  value: string;
}

export interface CompetitorComparison {
  id: string;
  pair: string;
  focus: string;
  pricingDelta: string;
  hiringDelta: string;
  sentiment: string;
  launches: string;
  insight: string;
}

export interface CompetitorCardItem {
  id: string;
  name: string;
  industry: string;
  website: string;
  riskLevel: Severity;
  signalsCount: number;
  lastCheckedAt: string;
  insight: string;
}

export interface DashboardFocusCompany {
  id: string;
  name: string;
  industry: string;
  website: string;
  riskLevel: Severity;
  signalsCount: number;
  lastCheckedAt: string;
  summary: string;
  keyFindings: string[];
  signals: Array<{
    type: string;
    severity: Severity;
    message: string;
    confidence?: number | null;
    evidence: string[];
  }>;
  sourceUrls: string[];
  topAlerts: AlertItem[];
  evidence: Array<{
    title: string;
    url: string;
    snippet?: string | null;
    domain?: string | null;
    publishedAt?: string | null;
  }>;
}

export interface ComparisonRow {
  company: string;
  pricing: string;
  hiring: string;
  risk: string;
  launches: string;
}

export interface TimelineEvent {
  time: string;
  title: string;
  detail: string;
}

export interface ReportItem {
  id: string;
  title: string;
  category: string;
  updatedAt: string;
  excerpt: string;
  status: "Draft" | "Ready" | "Exported";
}

export interface ReportDetailItem {
  id: string;
  title: string;
  company?: string | null;
  summary: string;
  signals: Array<{
    type: string;
    severity: Severity;
    message: string;
    confidence?: number | null;
    evidence: string[];
  }>;
  recommendations: string[];
  createdAt: string;
}

export interface SearchSuggestion {
  name: string;
  category: string;
}

export interface SignalHighlight {
  title: string;
  description: string;
}

export interface TrendChartsData {
  categories: Array<{ name: string; value: number }>;
  severities: Array<{ name: string; value: number; color: string }>;
  totalSignals: number;
  dominantCategory: string | null;
  highPrioritySignals: number;
}
