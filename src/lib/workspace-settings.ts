export const SETTINGS_STORAGE_KEY = "wasabi-workspace-settings";

export interface WorkspaceSettings {
  defaultSearchLimit: number;
  defaultMonitoringFrequency: "hourly" | "daily" | "weekly";
  autoPinSearchResults: boolean;
}

export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  defaultSearchLimit: 5,
  defaultMonitoringFrequency: "daily",
  autoPinSearchResults: false,
};

export function readWorkspaceSettings(): WorkspaceSettings {
  if (typeof window === "undefined") {
    return DEFAULT_WORKSPACE_SETTINGS;
  }

  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_WORKSPACE_SETTINGS;
    return {
      ...DEFAULT_WORKSPACE_SETTINGS,
      ...(JSON.parse(raw) as Partial<WorkspaceSettings>),
    };
  } catch {
    return DEFAULT_WORKSPACE_SETTINGS;
  }
}

export function saveWorkspaceSettings(settings: WorkspaceSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function resetWorkspaceSettings(): WorkspaceSettings {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SETTINGS_STORAGE_KEY);
  }
  return DEFAULT_WORKSPACE_SETTINGS;
}
