"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { addCompanyToDashboard, searchIntelligence, toAlertItems, type BackendSearchResponse } from "@/lib/backend-client";
import { saveLocalDashboardFocus } from "@/lib/local-dashboard-focus";
import { getSafeExternalUrl } from "@/lib/utils";
import { readWorkspaceSettings } from "@/lib/workspace-settings";
import { useIntelligenceStore } from "@/store/intelligence-store";

export function LiveSearchResults({ query }: { query: string }) {
  const router = useRouter();
  const refreshFromBackend = useIntelligenceStore((state) => state.refreshFromBackend);
  const [result, setResult] = useState<BackendSearchResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(query));
  const [error, setError] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [addingToDashboard, setAddingToDashboard] = useState(false);
  const [addedToDashboard, setAddedToDashboard] = useState(false);

  useEffect(() => {
    if (!query) {
      setResult(null);
      setError(null);
      setLoading(false);
      setAddError(null);
      setAddingToDashboard(false);
      setAddedToDashboard(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    async function runSearch() {
      setLoading(true);
      setError(null);
      setAddError(null);
      setAddedToDashboard(false);

      try {
        const settings = readWorkspaceSettings();
        const response = await searchIntelligence(
          query,
          query,
          { signal: controller.signal },
          settings.defaultSearchLimit,
        );
        if (!cancelled) {
          setResult(response);
          if (settings.autoPinSearchResults) {
            try {
              await addCompanyToDashboard(response);
              saveLocalDashboardFocus(response);
              setAddedToDashboard(true);
            } catch {
              // Keep search result visible even if auto-pin fails
            }
          }
          void refreshFromBackend();
          router.refresh();
        }
      } catch (err) {
        if (cancelled || controller.signal.aborted) return;
        setResult(null);
        setError(err instanceof Error ? err.message : "Search failed.");
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    runSearch();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [query, refreshFromBackend, router]);

  if (!query) {
    return (
      <EmptyState
        title="Search the backend"
        description="Run a company query above to fetch live intelligence results and an AI-synthesized summary."
      />
    );
  }

  if (loading) {
    return (
      <Card className="p-6">
        <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Live search result</p>
        <h2 className="mt-2 text-2xl font-semibold">Searching {query}</h2>
        <p className="mt-4 text-sm leading-7 text-slate-300">
          Fetching web search results and synthesizing the intelligence summary.
        </p>
      </Card>
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Live search failed"
        description={error}
      />
    );
  }

  if (!result) {
    return (
      <EmptyState
        title="No search result"
        description="The backend did not return a search result for this query."
      />
    );
  }

  const generatedAlerts = toAlertItems(result.alerts);

  async function handleAddToDashboard() {
    if (!result) {
      return;
    }

    try {
      setAddingToDashboard(true);
      setAddError(null);
      await addCompanyToDashboard(result);
      saveLocalDashboardFocus(result);
      setAddedToDashboard(true);
      void refreshFromBackend();
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not add company to dashboard.";
      if (message.includes("/api/dashboard/focus: 404")) {
        saveLocalDashboardFocus(result);
        setAddedToDashboard(true);
        setAddError("Added locally. Redeploy the backend so dashboard pinning is saved on the server too.");
        return;
      }

      setAddError(message);
    } finally {
      setAddingToDashboard(false);
    }
  }

  return (
    <Card className="p-6">
      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Live search result</p>
      <h2 className="mt-2 text-2xl font-semibold">{result.company}</h2>
      <p className="mt-4 text-sm leading-7 text-slate-300">{result.summary}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button onClick={handleAddToDashboard} disabled={addingToDashboard || addedToDashboard}>
          {addingToDashboard ? "Adding..." : addedToDashboard ? "Added to dashboard" : "Add to dashboard"}
        </Button>
        {addedToDashboard ? (
          <Button variant="secondary" onClick={() => router.push("/dashboard")}>
            View dashboard
          </Button>
        ) : null}
      </div>
      {addError ? (
        <p className={`mt-3 text-sm ${addError.startsWith("Added locally") ? "text-amber-300" : "text-rose-300"}`}>
          {addError}
        </p>
      ) : null}
      <div className="mt-5 space-y-3">
        {generatedAlerts.map((alert) => {
          const href = getSafeExternalUrl(alert.source);
          const content = (
            <div className="rounded-2xl border border-white/6 bg-card/[0.03] p-4 transition hover:border-cyan/20">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-white">{alert.title}</p>
                  <p className="mt-2 text-sm text-slate-400">{alert.summary}</p>
                </div>
                {href ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-300">
                    Open
                    <ExternalLink className="h-3.5 w-3.5" />
                  </span>
                ) : null}
              </div>
            </div>
          );

          return href ? (
            <a key={alert.id} href={href} target="_blank" rel="noreferrer" className="block decoration-transparent">
              {content}
            </a>
          ) : (
            <div key={alert.id}>{content}</div>
          );
        })}
      </div>
      <div className="mt-5 space-y-3">
        {result.results.map((item) => {
          const href = getSafeExternalUrl(item.url);

          return (
            <div
              key={item.id}
              className="rounded-2xl border border-white/6 bg-card/[0.03] p-4 transition hover:border-cyan/20"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium text-white">{item.title}</p>
                  <p className="mt-1 text-sm text-slate-400">{item.snippet ?? item.domain ?? item.url}</p>
                </div>
                {href ? (
                  <Button asChild size="sm" variant="secondary">
                    <a href={href} target="_blank" rel="noreferrer">
                      Open source
                    </a>
                  </Button>
                ) : (
                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-500">No link</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
