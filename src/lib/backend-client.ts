import {
  type BackendAlert,
  type BackendMonitoringTask,
  type BackendReportListItem,
  type BackendReportResponse,
  type BackendSearchResponse,
  toAlertItems,
  toMonitoringEvents,
  toMonitoringStatus,
  toReportDetail,
  toReportItems,
} from "@/lib/mappers";

export {
  toAlertItems,
  toMonitoringEvents,
  toMonitoringStatus,
  toReportDetail,
  toReportItems,
  type BackendAlert,
  type BackendMonitoringTask,
  type BackendSearchResponse,
};

const BACKEND_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://127.0.0.1:8000";
const CLIENT_FETCH_TIMEOUT_MS = 20000;

async function fetchBackend<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const abortExternal = () => controller.abort(init?.signal?.reason);
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error(`Backend request timed out after ${CLIENT_FETCH_TIMEOUT_MS}ms.`));
  }, CLIENT_FETCH_TIMEOUT_MS);

  if (init?.signal) {
    if (init.signal.aborted) {
      controller.abort(init.signal.reason);
    } else {
      init.signal.addEventListener("abort", abortExternal, { once: true });
    }
  }

  try {
    const response = await fetch(`${BACKEND_BASE_URL}${path}`, {
      ...init,
      cache: "no-store",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Backend request failed for ${path}: ${response.status} ${body}`);
    }

    return response.json() as Promise<T>;
  } catch (error) {
    if (timedOut) {
      throw new Error(`Backend request timed out for ${path}.`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    init?.signal?.removeEventListener("abort", abortExternal);
  }
}

export async function checkBackendHealthClient() {
  return fetchBackend<{ status: string }>("/health");
}

export async function searchIntelligence(
  query: string,
  company?: string,
  init?: RequestInit,
  maxResults = 5,
) {
  return fetchBackend<BackendSearchResponse>("/api/search", {
    ...init,
    method: "POST",
    body: JSON.stringify({
      query,
      company: company || query,
      max_results: maxResults,
    }),
  });
}

export async function addCompanyToDashboard(search: BackendSearchResponse, init?: RequestInit) {
  return fetchBackend("/api/dashboard/focus", {
    ...init,
    method: "POST",
    body: JSON.stringify({
      company: search.company,
    }),
  });
}

export async function getAlertsClient() {
  return fetchBackend<BackendAlert[]>("/api/alerts");
}

export async function markAlertReadClient(alertId: string) {
  return fetchBackend<{ id: string; read: boolean; message: string }>(
    `/api/alerts/${encodeURIComponent(alertId)}/read`,
    { method: "PATCH" },
  );
}

export async function getMonitoringTasksClient() {
  return fetchBackend<BackendMonitoringTask[]>("/api/monitoring");
}

export async function createMonitoringTaskClient(input: {
  company: string;
  target: string;
  target_url: string;
  frequency: string;
}) {
  return fetchBackend<BackendMonitoringTask>("/api/monitoring", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function getReportsClient() {
  return fetchBackend<BackendReportListItem[]>("/api/reports");
}

export async function getReportDetailClient(reportId: string) {
  return fetchBackend<BackendReportResponse>(`/api/reports/${encodeURIComponent(reportId)}`);
}

export async function createReportClient(input: {
  title: string;
  company?: string;
  search_query?: string;
  max_results?: number;
}) {
  return fetchBackend<BackendReportResponse>("/api/reports", {
    method: "POST",
    body: JSON.stringify({
      max_results: 5,
      ...input,
    }),
  });
}
