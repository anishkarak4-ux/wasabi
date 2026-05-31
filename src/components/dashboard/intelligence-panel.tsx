"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function IntelligencePanel({
  title,
  paragraphs,
}: {
  title: string;
  paragraphs: string[];
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card className="border-white/8 p-6">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">Executive Insight</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">{title}</h2>
          </div>
          <span className="rounded-full border border-white/10 px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-slate-500">
            Summary
          </span>
        </div>

        <p className="max-w-3xl text-base leading-8 text-slate-300">{paragraphs[0]}</p>

        {expanded ? (
          <div className="space-y-3 border-t border-white/8 pt-4">
            {paragraphs.slice(1).map((paragraph, idx) => (
              <p key={idx} className="max-w-3xl text-sm leading-7 text-slate-400">
                {paragraph}
              </p>
            ))}
          </div>
        ) : null}

        {paragraphs.length > 1 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
            className="h-auto p-0 text-sm font-medium text-slate-300 hover:bg-transparent hover:text-white"
          >
            {expanded ? "Hide detail" : "Show detail"}
            <ChevronDown className={cn("ml-1.5 h-4 w-4 transition-transform", expanded && "rotate-180")} />
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
