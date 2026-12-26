import { AlertsWorkspace } from "@/components/alerts/alerts-workspace";
import { getAlerts, getSettledValue, toAlertItems } from "@/lib/backend";

export default async function AlertsPage() {
  const [alertsResult] = await Promise.allSettled([getAlerts()]);
  const initialAlerts = toAlertItems(getSettledValue(alertsResult, []));

  return <AlertsWorkspace initialAlerts={initialAlerts} />;
}
