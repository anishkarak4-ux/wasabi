import { MonitoringWorkspace } from "@/components/monitoring/monitoring-workspace";
import {
  getAlerts,
  getMonitoringTasks,
  getSettledValue,
  toSignalHighlight,
} from "@/lib/backend";

export default async function MonitoringPage() {
  const [monitoringResult, alertsResult] = await Promise.allSettled([
    getMonitoringTasks(),
    getAlerts(),
  ]);
  const monitoringTasks = getSettledValue(monitoringResult, []);
  const alerts = getSettledValue(alertsResult, []);

  return (
    <MonitoringWorkspace
      initialTasks={monitoringTasks}
      initialAlerts={alerts}
      initialSignal={toSignalHighlight(null, alerts)}
    />
  );
}
