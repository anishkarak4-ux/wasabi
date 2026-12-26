"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useIntelligenceStore } from "@/store/intelligence-store";
import { useUIStore } from "@/store/ui-store";

const BACKEND_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://127.0.0.1:8000";
const REFRESH_DELAY_MS = 300;
const MAX_RETRY_DELAY_MS = 30_000;

/** Listens for backend changes over a WebSocket and reloads the data on screen. */
export function LiveUpdates() {
  const router = useRouter();
  const refreshFromBackend = useIntelligenceStore((state) => state.refreshFromBackend);
  const setLiveConnected = useUIStore((state) => state.setLiveConnected);

  useEffect(() => {
    let socket: WebSocket | null = null;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let failedAttempts = 0;
    let hasConnected = false;
    let stopped = false;

    // One action can cause several changes, so group them into a single reload
    const scheduleRefresh = () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        void refreshFromBackend();
        router.refresh();
      }, REFRESH_DELAY_MS);
    };

    const connect = () => {
      socket = new WebSocket(`${BACKEND_BASE_URL.replace(/^http/, "ws")}/ws/updates`);

      socket.onmessage = (event) => {
        const message = JSON.parse(event.data) as { type: string };
        if (message.type === "connected") {
          failedAttempts = 0;
          setLiveConnected(true);
          // Changes may have been missed while the connection was down
          if (hasConnected) scheduleRefresh();
          hasConnected = true;
        } else if (message.type === "changed") {
          scheduleRefresh();
        }
      };

      socket.onclose = () => {
        if (stopped) return;
        setLiveConnected(false);
        const delay = Math.min(1000 * 2 ** failedAttempts, MAX_RETRY_DELAY_MS);
        failedAttempts += 1;
        retryTimer = setTimeout(connect, delay);
      };
    };

    connect();

    return () => {
      stopped = true;
      clearTimeout(refreshTimer);
      clearTimeout(retryTimer);
      setLiveConnected(false);
      socket?.close();
    };
  }, [refreshFromBackend, router, setLiveConnected]);

  return null;
}
