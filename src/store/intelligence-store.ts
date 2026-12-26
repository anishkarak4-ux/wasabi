"use client";

import { create } from "zustand";

import {
  getAlertsClient,
  getMonitoringTasksClient,
  markAlertReadClient,
  toAlertItems,
  toMonitoringEvents,
} from "@/lib/backend-client";
import type { AlertItem, MonitoringEvent } from "@/types";

interface IntelligenceState {
  notifications: number;
  alerts: AlertItem[];
  monitoringFeed: MonitoringEvent[];
  hydrate: (payload: { alerts: AlertItem[]; monitoringFeed: MonitoringEvent[] }) => void;
  dismissNotification: () => Promise<void>;
  markAlertRead: (alertId: string) => Promise<void>;
  addMonitoringEvent: (event: MonitoringEvent) => void;
  refreshFromBackend: () => Promise<void>;
}

export const useIntelligenceStore = create<IntelligenceState>((set, get) => ({
  notifications: 0,
  alerts: [],
  monitoringFeed: [],
  hydrate: ({ alerts, monitoringFeed }) =>
    set({
      alerts,
      monitoringFeed,
      notifications: alerts.filter((alert) => !alert.read).length,
    }),
  dismissNotification: async () => {
    const target = get().alerts.find((alert) => !alert.read) ?? get().alerts[0];
    if (!target) return;

    await get().markAlertRead(target.id);
  },
  markAlertRead: async (alertId: string) => {
    set((state) => {
      const updated = state.alerts.map((alert) =>
        alert.id === alertId ? { ...alert, read: true } : alert,
      );
      return {
        alerts: updated,
        notifications: updated.filter((alert) => !alert.read).length,
      };
    });

    try {
      await markAlertReadClient(alertId);
    } catch {
      // Keep optimistic client state if alert is local-only or backend is temporarily unreachable
    }
  },
  addMonitoringEvent: (event) =>
    set((state) => ({
      monitoringFeed: [event, ...state.monitoringFeed],
    })),
  refreshFromBackend: async () => {
    try {
      const [rawAlerts, rawTasks] = await Promise.all([
        getAlertsClient(),
        getMonitoringTasksClient(),
      ]);
      get().hydrate({
        alerts: toAlertItems(rawAlerts),
        monitoringFeed: toMonitoringEvents(rawTasks),
      });
    } catch {
      // Preserve existing state if backend refresh fails
    }
  },
}));
