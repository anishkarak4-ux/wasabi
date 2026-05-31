"use client";

import { motion } from "framer-motion";

import type { AlertItem } from "@/types";
import { SeverityBadge } from "@/components/alerts/severity-badge";
import { Card } from "@/components/ui/card";

export function AlertCard({ alert, index = 0 }: { alert: AlertItem; index?: number }) {
  const content = (
    <Card className="group cursor-pointer border-white/8 p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/8 bg-white/[0.02] text-xs font-bold text-foreground">
            {alert.companyMark}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">{alert.company}</span>
              <span className="text-[10px] text-muted/60">&bull;</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted/60">{alert.timestamp}</span>
            </div>
            <p className="mt-1 text-sm font-medium leading-snug text-foreground">{alert.title}</p>
            <p className="mt-2 text-xs leading-relaxed text-muted line-clamp-2">{alert.summary}</p>
          </div>
        </div>
        <SeverityBadge severity={alert.severity} />
      </div>
    </Card>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
    >
      {alert.source && alert.source !== "AI Intelligence" ? (
        <a href={alert.source} target="_blank" rel="noreferrer" className="block decoration-transparent">
          {content}
        </a>
      ) : (
        content
      )}
    </motion.div>
  );
}
