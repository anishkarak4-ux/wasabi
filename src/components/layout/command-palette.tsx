"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Command, SearchIcon } from "lucide-react";
import Link from "next/link";

import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useUIStore } from "@/store/ui-store";
import type { SearchSuggestion } from "@/types";

export function CommandPalette({ suggestions }: { suggestions: SearchSuggestion[] }) {
  const router = useRouter();
  const { commandPaletteOpen, toggleCommandPalette, setSelectedCompany } = useUIStore();
  const [query, setQuery] = useState("");

  const navigateToSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setSelectedCompany(trimmed);
    setQuery("");
    toggleCommandPalette(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateToSearch(query);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        toggleCommandPalette();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleCommandPalette]);

  const filtered = useMemo(() => {
    if (!query) return suggestions;
    return suggestions.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()));
  }, [query, suggestions]);

  return (
    <Dialog open={commandPaletteOpen} onOpenChange={toggleCommandPalette}>
      <DialogContent className="overflow-hidden p-0 max-w-2xl">
        <div className="border-b border-line p-8">
          <DialogTitle className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-400">
            Quick Access
          </DialogTitle>
          <DialogDescription className="sr-only">
            Search companies, market markers, and portfolio assets.
          </DialogDescription>
          <form onSubmit={onSubmit} className="mt-4 flex items-center gap-4 rounded-xl border border-line bg-panel px-5 py-1 focus-within:border-teal-500/50 focus-within:ring-2 focus-within:ring-teal-500/10">
            <SearchIcon className="h-5 w-5 text-muted/60" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Type a company name and press Enter..."
              autoFocus
              className="h-12 border-0 bg-transparent px-0 text-lg font-medium text-foreground placeholder:text-muted/60 shadow-none focus-visible:ring-0"
            />
            <div className="hidden items-center gap-1.5 rounded-lg border border-line bg-card px-2 py-1 text-[10px] font-bold text-muted/60 sm:flex">
              <Command className="h-3 w-3" />K
            </div>
          </form>
        </div>

        <div className="max-h-[480px] space-y-1 overflow-y-auto p-4 pt-2">
          <div className="px-4 py-2">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted/60">Suggestions</p>
          </div>
          {filtered.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => navigateToSearch(item.name)}
              className="group flex w-full items-center justify-between rounded-xl px-4 py-3.5 text-left transition-colors hover:bg-teal-900/40"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-card text-xs font-bold text-foreground group-hover:border-teal-500/40 group-hover:text-teal-400">
                  {item.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{item.name}</p>
                  <p className="text-xs text-muted">{item.category}</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100 group-hover:text-teal-400" />
            </button>
          ))}

          {filtered.length === 0 && (
            <div className="py-10 text-center">
              <p className="text-sm text-muted/70">
                {query.trim()
                  ? `Press Enter to search "${query.trim()}"`
                  : "No tracked companies yet. Type any company above and press Enter."}
              </p>
            </div>
          )}

          <div className="mt-4 border-t border-white/10 p-4">
            <Link
              href="/search"
              onClick={() => toggleCommandPalette(false)}
              className="flex items-center justify-center gap-2 rounded-xl bg-panel px-4 py-3 text-sm font-semibold text-muted transition-colors hover:text-foreground"
            >
              Open search workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
