"use client";

import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";

import { AlertsFeed } from "@/components/dashboard/alerts-feed";
import { SeverityBadge } from "@/components/alerts/severity-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getSafeExternalUrl } from "@/lib/utils";
import { useIntelligenceStore } from "@/store/intelligence-store";
import type { AlertItem } from "@/types";

export function AlertsWorkspace({ initialAlerts }: { initialAlerts: AlertItem[] }) {
  const { alerts: storeAlerts, markAlertRead, refreshFromBackend } = useIntelligenceStore();
  const alerts = storeAlerts.length > 0 || initialAlerts.length === 0 ? storeAlerts : initialAlerts;
  const [selectedId, setSelectedId] = useState<string | null>(initialAlerts[0]?.id ?? null);

  useEffect(() => {
    void refreshFromBackend();
  }, [refreshFromBackend]);

  const selectedAlert = alerts.find((item) => item.id === selectedId) ?? alerts[0] ?? null;
  const safeSource = getSafeExternalUrl(selectedAlert?.source);

  const counts = {
    critical: alerts.filter((alert) => alert.severity === "critical").length,
    high: alerts.filter((alert) => alert.severity === "high").length,
    medium: alerts.filter((alert) => alert.severity === "medium").length,
    low: alerts.filter((alert) => alert.severity === "low").length,
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <AlertsFeed
        items={alerts}
        selectedAlertId={selectedAlert?.id ?? null}
        onSelectAlert={(alert) => setSelectedId(alert.id)}
        onMarkRead={(id) => void markAlertRead(id)}
      />
      <div className="space-y-6">
        <Card className="p-6">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Alert analytics</p>
          <h1 className="mt-2 text-3xl font-semibold">Manage signal urgency</h1>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              ["Critical", counts.critical.toString()],
              ["High", counts.high.toString()],
              ["Medium", counts.medium.toString()],
              ["Low", counts.low.toString()],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-white/6 bg-card/[0.03] p-4">
                <p className="text-sm text-slate-400">{label}</p>
                <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Alert detail</p>
          {selectedAlert ? (
            <div className="mt-4 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-lg font-semibold text-white">{selectedAlert.company}</p>
                  <p className="text-sm text-slate-400">{selectedAlert.title}</p>
                </div>
                <SeverityBadge severity={selectedAlert.severity} />
              </div>
              <p className="text-sm leading-7 text-slate-300">{selectedAlert.summary}</p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {safeSource ? (
                  <Button asChild size="sm" variant="secondary">
                    <a href={safeSource} target="_blank" rel="noreferrer">
                      Open source
                      <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                    </a>
                  </Button>
                ) : null}
                {!selectedAlert.read ? (
                  <Button size="sm" onClick={() => void markAlertRead(selectedAlert.id)}>
                    Mark as read
                  </Button>
                ) : (
                  <span className="text-xs uppercase tracking-wider text-slate-400">Marked read</span>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm leading-7 text-slate-400">
              No alert selected yet. Run a company search to populate live alerts.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
