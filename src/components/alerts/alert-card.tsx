"use client";

import { motion } from "framer-motion";
import { Check, ExternalLink } from "lucide-react";

import type { AlertItem } from "@/types";
import { SeverityBadge } from "@/components/alerts/severity-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getSafeExternalUrl } from "@/lib/utils";

export function AlertCard({
  alert,
  index = 0,
  selected = false,
  onSelect,
  onMarkRead,
}: {
  alert: AlertItem;
  index?: number;
  selected?: boolean;
  onSelect?: (alert: AlertItem) => void;
  onMarkRead?: (alertId: string) => void;
}) {
  const safeSourceUrl = getSafeExternalUrl(alert.source);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
    >
      <Card
        onClick={onSelect ? () => onSelect(alert) : undefined}
        className={`group p-5 transition ${
          onSelect || safeSourceUrl ? "cursor-pointer hover:border-teal-500/30 hover:shadow-md" : ""
        } ${selected ? "border-teal-500/50 bg-teal-900/10" : "border-white/8"} ${
          alert.read ? "opacity-70" : ""
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/8 bg-white/[0.02] text-xs font-bold text-foreground">
              {alert.companyMark}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground">{alert.company}</span>
                <span className="text-[10px] text-muted/60">&bull;</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted/60">{alert.timestamp}</span>
                {alert.read ? (
                  <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-slate-400">
                    Read
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-sm font-medium leading-snug text-foreground">{alert.title}</p>
              <p className="mt-2 text-xs leading-relaxed text-muted line-clamp-2">{alert.summary}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {safeSourceUrl ? (
                  <a
                    href={safeSourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(event) => event.stopPropagation()}
                    className="inline-flex items-center gap-1 text-xs font-medium text-teal-400 hover:underline"
                  >
                    Open source
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
                {onMarkRead && !alert.read ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={(event) => {
                      event.stopPropagation();
                      onMarkRead(alert.id);
                    }}
                    className="h-7 px-2.5 text-[11px]"
                  >
                    <Check className="mr-1 h-3 w-3" />
                    Mark read
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
          <SeverityBadge severity={alert.severity} />
        </div>
      </Card>
    </motion.div>
  );
}
