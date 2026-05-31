import type { AlertItem, TrendChartsData } from "@/types";

export function buildTrendChartsData(alerts: AlertItem[]): TrendChartsData {
  const categoryBuckets: Array<{ key: AlertItem["category"]; label: string }> = [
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
  ] as const;

  const categories = categoryBuckets.map((bucket) => ({
    name: bucket.label,
    value: alerts.filter((alert) => alert.category === bucket.key).length,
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
