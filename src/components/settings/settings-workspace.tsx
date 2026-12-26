"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { checkBackendHealthClient } from "@/lib/backend-client";
import {
  DEFAULT_WORKSPACE_SETTINGS,
  readWorkspaceSettings,
  resetWorkspaceSettings,
  saveWorkspaceSettings,
  type WorkspaceSettings,
} from "@/lib/workspace-settings";

export function SettingsWorkspace() {
  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_WORKSPACE_SETTINGS);
  const [healthStatus, setHealthStatus] = useState<"idle" | "checking" | "ok" | "error">("idle");
  const [healthMessage, setHealthMessage] = useState("Click Test Connection to check backend reachability.");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setSettings(readWorkspaceSettings());
  }, []);

  async function handleCheckHealth() {
    try {
      setHealthStatus("checking");
      const res = await checkBackendHealthClient();
      setHealthStatus(res.status === "ok" ? "ok" : "error");
      setHealthMessage(`Backend responded: ${JSON.stringify(res)}`);
    } catch (err) {
      setHealthStatus("error");
      setHealthMessage(err instanceof Error ? err.message : "Could not reach backend.");
    }
  }

  function handleSave() {
    saveWorkspaceSettings(settings);
    setSavedNotice("Preferences saved in browser storage.");
    setTimeout(() => setSavedNotice(null), 3000);
  }

  function handleReset() {
    setSettings(resetWorkspaceSettings());
    setSavedNotice("Preferences reset to defaults.");
    setTimeout(() => setSavedNotice(null), 3000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Settings</p>
          <h1 className="mt-2 text-3xl font-semibold">Platform configuration</h1>
        </div>
        <div className="flex gap-3">
          <Button type="button" variant="secondary" onClick={handleReset}>
            Reset defaults
          </Button>
          <Button type="button" onClick={handleSave}>
            Save preferences
          </Button>
        </div>
      </div>

      {savedNotice ? (
        <Card className="border-teal-500/30 bg-teal-900/15 p-4 text-sm text-teal-300">
          {savedNotice}
        </Card>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-xl font-semibold">Backend Connection</h2>
          <p className="mt-2 text-sm text-slate-300">
            Verify live connectivity to the FastAPI intelligence service.
          </p>
          <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-white/6 bg-card/[0.03] p-4">
            <div className="text-sm">
              <p className="font-medium text-white">
                Status:{" "}
                <span
                  className={
                    healthStatus === "ok"
                      ? "text-teal-400"
                      : healthStatus === "error"
                        ? "text-rose-400"
                        : "text-slate-300"
                  }
                >
                  {healthStatus === "idle" ? "Not tested" : healthStatus.toUpperCase()}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-400">{healthMessage}</p>
            </div>
            <Button type="button" size="sm" variant="secondary" onClick={() => void handleCheckHealth()}>
              {healthStatus === "checking" ? "Checking..." : "Test Connection"}
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl font-semibold">Search & Monitoring Defaults</h2>
          <p className="mt-2 text-sm text-slate-300">
            Applied automatically to live searches and new monitoring jobs in this browser.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="space-y-2 text-sm">
              <span className="text-slate-300">Default monitoring frequency</span>
              <select
                value={settings.defaultMonitoringFrequency}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    defaultMonitoringFrequency: e.target.value as WorkspaceSettings["defaultMonitoringFrequency"],
                  }))
                }
                className="block h-10 w-full rounded-md border border-line bg-panel px-3 py-2 text-sm text-foreground"
              >
                <option value="hourly">Hourly</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </label>
            <label className="space-y-2 text-sm">
              <span className="text-slate-300">Search result depth</span>
              <select
                value={settings.defaultSearchLimit}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    defaultSearchLimit: Number(e.target.value),
                  }))
                }
                className="block h-10 w-full rounded-md border border-line bg-panel px-3 py-2 text-sm text-foreground"
              >
                <option value={3}>3 results</option>
                <option value={5}>5 results</option>
                <option value={8}>8 results</option>
                <option value={10}>10 results</option>
              </select>
            </label>
          </div>
          <label className="mt-4 flex items-center justify-between rounded-2xl border border-white/6 bg-card/[0.03] p-4 text-sm">
            <span className="text-slate-200">Auto-pin latest search to dashboard</span>
            <input
              type="checkbox"
              checked={settings.autoPinSearchResults}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, autoPinSearchResults: e.target.checked }))
              }
              className="h-4 w-4 accent-teal-500"
            />
          </label>
        </Card>
      </div>
    </div>
  );
}
