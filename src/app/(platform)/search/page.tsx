import Link from "next/link";

import { SearchBar } from "@/components/dashboard/search-bar";
import { CompetitorCard } from "@/components/competitors/competitor-card";
import { LiveSearchResults } from "@/components/search/live-search-results";
import { Card } from "@/components/ui/card";
import {
  getCompetitors,
  getSettledValue,
  toCompetitorCards,
  toSearchSuggestions,
} from "@/lib/backend";

const QUICK_PROMPTS = ["Tesla", "OpenAI", "Anthropic", "NVIDIA"];

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const query = params.q?.trim() ?? "";

  const [competitorsResult] = await Promise.allSettled([getCompetitors()]);

  const competitors = toCompetitorCards(getSettledValue(competitorsResult, []));
  const suggestions = toSearchSuggestions(getSettledValue(competitorsResult, []));

  return (
    <div className="space-y-6">
      <SearchBar defaultValue={query} suggestions={suggestions} />
      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <Card className="p-6">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Search intelligence</p>
          <h1 className="mt-2 text-3xl font-semibold">Search companies and markets</h1>
          <div className="mt-5 space-y-3">
            {suggestions.length > 0 ? (
              suggestions.map((item) => (
                <Link
                  key={item.name}
                  href={`/search?q=${encodeURIComponent(item.name)}`}
                  className="block rounded-2xl border border-white/6 bg-card/[0.03] px-4 py-4 transition hover:border-teal-500/40"
                >
                  <p className="font-medium text-white">{item.name}</p>
                  <p className="mt-1 text-sm text-slate-400">{item.category}</p>
                </Link>
              ))
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-slate-400">Quick searches to get started:</p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_PROMPTS.map((company) => (
                    <Link
                      key={company}
                      href={`/search?q=${encodeURIComponent(company)}`}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-teal-500/40 hover:text-white"
                    >
                      {company}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>
        <div className="space-y-6">
          <LiveSearchResults query={query} />
          {competitors.map((item) => (
            <CompetitorCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
}
