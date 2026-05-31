"use client";

import { useUIStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";

const filters = ["all", "pricing", "hiring", "sentiment", "funding", "launch"];

export function AlertFilters() {
  const { selectedAlertFilter, setSelectedAlertFilter } = useUIStore();

  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((filter) => (
        <button
          key={filter}
          onClick={() => setSelectedAlertFilter(filter)}
          className={cn(
            "rounded-full border px-3 py-2 text-[11px] uppercase tracking-[0.16em] transition",
            selectedAlertFilter === filter
              ? "border-teal-500/30 bg-teal-500/10 text-teal-200"
              : "border-white/10 bg-transparent text-slate-500 hover:border-white/20 hover:text-white",
          )}
        >
          {filter}
        </button>
      ))}
    </div>
  );
}
