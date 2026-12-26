"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { MonitoringFeed } from "@/components/dashboard/monitoring-feed";
import { MonitoringStatus } from "@/components/monitoring/monitoring-status";
import { SignalCard } from "@/components/monitoring/signal-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  type BackendAlert,
  type BackendMonitoringTask,
  createMonitoringTaskClient,
  toMonitoringEvents,
  toMonitoringStatus,
} from "@/lib/backend-client";
import { useIntelligenceStore } from "@/store/intelligence-store";
import { readWorkspaceSettings } from "@/lib/workspace-settings";
import type { SignalHighlight } from "@/types";

export function MonitoringWorkspace({
  initialTasks,
  initialAlerts,
  initialSignal,
}: {
  initialTasks: BackendMonitoringTask[];
  initialAlerts: BackendAlert[];
  initialSignal: SignalHighlight;
}) {
  const router = useRouter();
  const { addMonitoringEvent, refreshFromBackend } = useIntelligenceStore();
  const [tasks, setTasks] = useState<BackendMonitoringTask[]>(initialTasks);
  const [company, setCompany] = useState("");
  const [target, setTarget] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [frequency, setFrequency] = useState("daily");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setTasks(initialTasks);
  }, [initialTasks]);

  useEffect(() => {
    setFrequency(readWorkspaceSettings().defaultMonitoringFrequency);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (company.trim().length < 2 || target.trim().length < 2 || targetUrl.trim().length < 5) {
      setError("Please fill in company, monitoring target, and a valid URL.");
      return;
    }

    try {
      setSubmitting(true);
      const created = await createMonitoringTaskClient({
        company: company.trim(),
        target: target.trim(),
        target_url: targetUrl.trim(),
        frequency,
      });
      setTasks((prev) => [created, ...prev]);
      const [mapped] = toMonitoringEvents([created]);
      if (mapped) {
        addMonitoringEvent(mapped);
      }
      setCompany("");
      setTarget("");
      setTargetUrl("");
      setSuccess(`Monitoring started for ${created.company}.`);
      void refreshFromBackend();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create monitoring task.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-6">
        <Card className="p-6">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">New monitoring job</p>
          <h1 className="mt-2 text-2xl font-semibold">Watch a company surface</h1>
          <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
            <Input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company (e.g. Anthropic)"
              required
            />
            <Input
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="Target (e.g. Pricing page)"
              required
            />
            <Input
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="URL (e.g. https://www.anthropic.com/pricing)"
              required
              className="sm:col-span-2"
            />
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className="h-10 rounded-md border border-line bg-panel px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40"
            >
              <option value="hourly">Hourly</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Adding..." : "Add monitoring job"}
            </Button>
          </form>
          {error ? <p className="mt-3 text-sm text-rose-300">{error}</p> : null}
          {success ? <p className="mt-3 text-sm text-teal-400">{success}</p> : null}
        </Card>

        <MonitoringFeed items={toMonitoringEvents(tasks)} />
      </div>

      <div className="space-y-6">
        <MonitoringStatus statuses={toMonitoringStatus(tasks, initialAlerts)} />
        <SignalCard signal={initialSignal} />
      </div>
    </div>
  );
}
