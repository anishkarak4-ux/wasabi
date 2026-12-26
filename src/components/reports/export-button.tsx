"use client";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ReportDetailItem, ReportItem } from "@/types";

export function ExportButton({
  report,
  detail,
}: {
  report?: ReportItem | null;
  detail?: ReportDetailItem | null;
}) {
  const active = detail ?? report;

  function handleExport() {
    if (!active) return;

    const lines = detail
      ? [
          `# ${detail.title}`,
          detail.company ? `Company: ${detail.company}` : "",
          `Generated: ${detail.createdAt}`,
          "",
          "## Executive Summary",
          detail.summary,
          "",
          ...(detail.signals.length
            ? [
                "## Key Signals",
                ...detail.signals.map(
                  (signal) => `- [${signal.severity.toUpperCase()}] (${signal.type}) ${signal.message}`,
                ),
                "",
              ]
            : []),
          ...(detail.recommendations.length
            ? [
                "## Recommendations",
                ...detail.recommendations.map((rec, index) => `${index + 1}. ${rec}`),
                "",
              ]
            : []),
        ].filter((line) => line !== undefined)
      : [
          `# ${report!.title}`,
          `Updated: ${report!.updatedAt}`,
          `Status: ${report!.status}`,
          "",
          report!.excerpt,
        ];

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const slug = active.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "wasabi-report";
    link.href = url;
    link.download = `${slug}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <Button type="button" variant="secondary" disabled={!active} onClick={handleExport}>
      <Download className="mr-2 h-4 w-4" />
      Export Brief (.md)
    </Button>
  );
}
