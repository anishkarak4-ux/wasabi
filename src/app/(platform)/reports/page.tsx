import { ReportsWorkspace } from "@/components/reports/reports-workspace";
import {
  getReportDetail,
  getReports,
  getSettledValue,
  toReportDetail,
  toReportItems,
} from "@/lib/backend";

export default async function ReportsPage() {
  const [reportsResult] = await Promise.allSettled([getReports()]);
  const rawReports = getSettledValue(reportsResult, []);
  const reports = toReportItems(rawReports);

  let initialDetail = null;
  if (rawReports[0]?.id) {
    try {
      initialDetail = toReportDetail(await getReportDetail(rawReports[0].id));
    } catch {
      initialDetail = null;
    }
  }

  return <ReportsWorkspace initialReports={reports} initialDetail={initialDetail} />;
}
