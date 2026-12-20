import { AppData, EMPTY_APP_DATA } from "@/types";

const STORAGE_KEY = "orbit-project-manager:v1";
let snapshot: AppData = EMPTY_APP_DATA;
let loaded = false;
const listeners = new Set<() => void>();

function readStorage(): AppData {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return EMPTY_APP_DATA;

  const parsed: unknown = JSON.parse(raw);
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("projects" in parsed) ||
    !("tasks" in parsed) ||
    !("snippets" in parsed) ||
    !Array.isArray(parsed.projects) ||
    !Array.isArray(parsed.tasks) ||
    !Array.isArray(parsed.snippets)
  ) {
    throw new Error("Saved project data has an invalid format.");
  }

  return parsed as AppData;
}

export function getAppDataSnapshot(): AppData {
  if (typeof window === "undefined") return EMPTY_APP_DATA;
  if (!loaded) {
    snapshot = readStorage();
    loaded = true;
  }
  return snapshot;
}

export function getServerAppDataSnapshot(): AppData {
  return EMPTY_APP_DATA;
}

export function subscribeToAppData(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function updateAppData(update: (current: AppData) => AppData): void {
  const next = update(getAppDataSnapshot());
  if (next === snapshot) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  snapshot = next;
  loaded = true;
  listeners.forEach((listener) => listener());
}
