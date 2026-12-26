"use client";

import { useMemo } from "react";

import { AlertCard } from "@/components/alerts/alert-card";
import { AlertFilters } from "@/components/alerts/alert-filters";
import { Card } from "@/components/ui/card";
import { useIntelligenceStore } from "@/store/intelligence-store";
import { useUIStore } from "@/store/ui-store";
import type { AlertItem } from "@/types";

export function AlertsFeed({
  items,
  selectedAlertId,
  onSelectAlert,
  onMarkRead,
}: {
  items?: AlertItem[];
  selectedAlertId?: string | null;
  onSelectAlert?: (alert: AlertItem) => void;
  onMarkRead?: (alertId: string) => void;
}) {
  const { alerts: storeAlerts, markAlertRead } = useIntelligenceStore();
  const { selectedAlertFilter } = useUIStore();
  const alerts = items ?? storeAlerts;
  const handleMarkRead = onMarkRead ?? markAlertRead;

  const filtered = useMemo(() => {
    if (selectedAlertFilter === "all") return alerts;
    return alerts.filter((alert) => alert.category === selectedAlertFilter);
  }, [alerts, selectedAlertFilter]);

  return (
    <Card className="border-white/8 p-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Alerts</p>
          <h3 className="text-2xl font-semibold text-white">Signals that actually need attention</h3>
          <p className="max-w-xl text-sm leading-6 text-slate-400">
            Filter by signal type to focus only on the alerts that matter for the current company.
          </p>
        </div>
        <AlertFilters />
      </div>

      <div className="mt-6 space-y-3">
        {filtered.length > 0 ? (
          filtered.map((alert, index) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              index={index}
              selected={selectedAlertId === alert.id}
              onSelect={onSelectAlert}
              onMarkRead={handleMarkRead}
            />
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-5">
            <p className="text-sm leading-6 text-slate-400">No alerts match the current filter.</p>
          </div>
        )}
      </div>
    </Card>
  );
}
