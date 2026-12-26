"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { EmptyState } from "@/components/common/empty-state";
import { ExportButton } from "@/components/reports/export-button";
import { ReportCard } from "@/components/reports/report-card";
import { ReportViewer } from "@/components/reports/report-viewer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  createReportClient,
  getReportDetailClient,
  toReportDetail,
} from "@/lib/backend-client";
import { useIntelligenceStore } from "@/store/intelligence-store";
import type { ReportDetailItem, ReportItem } from "@/types";

export function ReportsWorkspace({
  initialReports,
  initialDetail,
}: {
  initialReports: ReportItem[];
  initialDetail: ReportDetailItem | null;
}) {
  const router = useRouter();
  const refreshFromBackend = useIntelligenceStore((state) => state.refreshFromBackend);
  const [reports, setReports] = useState<ReportItem[]>(initialReports);
  const [selectedId, setSelectedId] = useState<string | null>(initialReports[0]?.id ?? null);
  const [detail, setDetail] = useState<ReportDetailItem | null>(initialDetail);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setReports(initialReports);
  }, [initialReports]);

  async function handleSelectReport(reportId: string) {
    setSelectedId(reportId);
    setError(null);
    try {
      setLoadingDetail(true);
      const full = await getReportDetailClient(reportId);
      setDetail(toReportDetail(full));
    } catch {
      setDetail(null);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleCreateReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError("Report title must be at least 3 characters.");
      return;
    }

    try {
      setCreating(true);
      const created = await createReportClient({
        title: title.trim(),
        company: company.trim() || undefined,
        search_query: searchQuery.trim() || undefined,
      });
      const mappedDetail = toReportDetail(created);
      const listItem: ReportItem = {
        id: created.id,
        title: created.title,
        category: created.signals.length > 0 ? "Market intelligence" : "Generated brief",
        updatedAt: mappedDetail.createdAt,
        excerpt: created.summary,
        status: created.signals.length > 0 ? "Ready" : "Draft",
      };

      setReports((prev) => [listItem, ...prev]);
      setSelectedId(created.id);
      setDetail(mappedDetail);
      setTitle("");
      setCompany("");
      setSearchQuery("");
      void refreshFromBackend();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate report.");
    } finally {
      setCreating(false);
    }
  }

  const selectedReport = reports.find((item) => item.id === selectedId) ?? reports[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Reports</p>
          <h1 className="mt-2 text-3xl font-semibold">AI-generated market briefs</h1>
        </div>
        <ExportButton report={selectedReport} detail={detail} />
      </div>

      <Card className="p-6">
        <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Generate brief</p>
        <form onSubmit={handleCreateReport} className="mt-4 grid gap-4 md:grid-cols-4">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Report title (e.g. OpenAI Q2 Brief)"
            required
          />
          <Input
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Company (optional)"
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search focus (optional)"
          />
          <Button type="submit" disabled={creating}>
            {creating ? "Generating..." : "Generate report"}
          </Button>
        </form>
        {error ? <p className="mt-3 text-sm text-rose-300">{error}</p> : null}
      </Card>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4">
          {reports.length > 0 ? (
            reports.map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                selected={selectedReport?.id === report.id}
                onSelect={(id) => void handleSelectReport(id)}
              />
            ))
          ) : (
            <EmptyState
              title="No reports yet"
              description="Generate a report above and it will appear here."
            />
          )}
        </div>
        <ReportViewer report={selectedReport} detail={detail} loading={loadingDetail} />
      </div>
    </div>
  );
}
