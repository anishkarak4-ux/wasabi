import { Card } from "@/components/ui/card";
import type { ReportDetailItem, ReportItem } from "@/types";

export function ReportViewer({
  report,
  detail,
  loading = false,
}: {
  report: ReportItem | null;
  detail?: ReportDetailItem | null;
  loading?: boolean;
}) {
  return (
    <Card className="p-6">
      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Report viewer</p>
      <div className="mt-5 space-y-5 rounded-[24px] border border-white/6 bg-card/[0.03] p-5 text-sm leading-7 text-slate-300">
        {loading ? (
          <p className="text-slate-400">Loading full intelligence report...</p>
        ) : detail ? (
          <>
            <div>
              <h2 className="text-2xl font-semibold text-white">{detail.title}</h2>
              <p className="mt-1 text-xs text-slate-400">
                {detail.company ? `${detail.company} · ` : ""}
                {detail.createdAt}
              </p>
            </div>
            <p className="text-slate-200">{detail.summary}</p>
            {detail.signals.length > 0 ? (
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Key signals</p>
                <ul className="mt-2 space-y-2">
                  {detail.signals.map((signal, index) => (
                    <li key={`${signal.type}-${index}`} className="rounded-xl border border-white/6 bg-white/[0.02] p-3">
                      <span className="font-semibold uppercase text-teal-400">{signal.type}</span>
                      <span className="mx-2 text-slate-500">({signal.severity})</span>
                      <span>{signal.message}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {detail.recommendations.length > 0 ? (
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Recommendations</p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-slate-300">
                  {detail.recommendations.map((rec, index) => (
                    <li key={`${rec}-${index}`}>{rec}</li>
                  ))}
                </ol>
              </div>
            ) : null}
          </>
        ) : report ? (
          <div className="whitespace-pre-wrap">
            {`# ${report.title}\n\n${report.excerpt}\n\nStatus: ${report.status}\nUpdated: ${report.updatedAt}`}
          </div>
        ) : (
          "No report is available yet. Generate one using the form to view it here."
        )}
      </div>
    </Card>
  );
}
