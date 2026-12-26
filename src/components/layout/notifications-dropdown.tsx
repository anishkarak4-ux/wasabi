"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, Dot } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useIntelligenceStore } from "@/store/intelligence-store";

export function NotificationsDropdown() {
  const { notifications, dismissNotification, alerts } = useIntelligenceStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const unreadAlerts = alerts.filter((alert) => !alert.read);
  const displayedAlerts = (unreadAlerts.length > 0 ? unreadAlerts : alerts).slice(0, 3);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="secondary"
        size="icon"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="relative"
      >
        <Bell className="h-4 w-4" />
        {notifications > 0 ? (
          <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-cyan" />
        ) : null}
      </Button>

      {open ? (
        <div className="absolute right-0 top-14 z-30 w-80">
          <Card className="p-3 shadow-2xl">
            <div className="mb-3 flex items-center justify-between px-2">
              <p className="text-sm font-medium text-white">
                Notifications {notifications > 0 ? `(${notifications})` : ""}
              </p>
              {notifications > 0 ? (
                <button
                  type="button"
                  onClick={() => void dismissNotification()}
                  className="text-xs text-slate-400 transition hover:text-white"
                >
                  Mark next read
                </button>
              ) : null}
            </div>
            <div className="space-y-2">
              {displayedAlerts.length > 0 ? (
                displayedAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`rounded-2xl border p-3 ${
                      alert.read
                        ? "border-white/5 bg-card/[0.02] opacity-65"
                        : "border-white/10 bg-card/[0.04]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-white">{alert.company}</p>
                      <Badge variant={alert.severity}>{alert.severity}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-slate-300">{alert.title}</p>
                    <div className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                      <Dot className="h-4 w-4" />
                      {alert.timestamp}
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-400">
                  No alerts yet. Run a search to generate notifications.
                </div>
              )}
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
