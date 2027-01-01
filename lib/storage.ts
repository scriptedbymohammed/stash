import { AppData, EMPTY_APP_DATA } from "@/types";
import type { ImportReceipt } from "@/types/import-receipt";

const STORAGE_KEY = "orbit-project-manager:v1";
const RECOVERY_PREFIX = `${STORAGE_KEY}:recovery:`;
let snapshot: AppData = EMPTY_APP_DATA;
let loaded = false;
let recoveryNotice: string | null = null;
let lastImportReceipt: ImportReceipt | null = null;
const listeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function isDateValue(value: unknown): boolean {
  if (!isString(value)) return false;
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isHttpUrl(value: string): boolean {
  try {
    const protocol = new URL(value).protocol;
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

function hasUniqueIds(items: unknown[]): boolean {
  const ids = items.map((item) => isRecord(item) ? item.id : undefined);
  return ids.every((id) => isString(id) && id.length > 0) && new Set(ids).size === ids.length;
}

function parseImportReceipt(value: unknown): ImportReceipt | null {
  if (!isRecord(value) || !isString(value.projectId) || !value.projectId ||
      !isString(value.projectName) || !value.projectName || !isString(value.importedAt) ||
      !isStringArray(value.taskIds) || !value.taskIds.every(Boolean) ||
      !isStringArray(value.snippetIds) || !value.snippetIds.every(Boolean) ||
      !isStringArray(value.resourceIds) || !value.resourceIds.every(Boolean) ||
      !hasUniqueIds(value.taskIds.map((id) => ({ id }))) ||
      !hasUniqueIds(value.snippetIds.map((id) => ({ id }))) ||
      !hasUniqueIds(value.resourceIds.map((id) => ({ id })))) return null;
  return {
    projectId: value.projectId,
    projectName: value.projectName,
    taskIds: value.taskIds,
    snippetIds: value.snippetIds,
    resourceIds: value.resourceIds,
    importedAt: value.importedAt
  };
}

export function normalizeAppData(value: unknown): AppData {
  if (!isRecord(value) || !Array.isArray(value.projects) || !Array.isArray(value.tasks) || !Array.isArray(value.snippets) ||
      (value.resources !== undefined && !Array.isArray(value.resources))) {
    throw new Error("Saved project data has an invalid format.");
  }

  const projects = value.projects;
  if (!projects.every((item) => isRecord(item) && isString(item.id) && isString(item.name) &&
      isString(item.description) && isString(item.color) &&
      (item.githubUrl === undefined || (isString(item.githubUrl) && (!item.githubUrl || isHttpUrl(item.githubUrl)))) &&
      (item.liveDemoUrl === undefined || (isString(item.liveDemoUrl) && (!item.liveDemoUrl || isHttpUrl(item.liveDemoUrl)))) &&
      (item.dueDate === undefined || isDateValue(item.dueDate)) &&
      isString(item.createdAt) && isString(item.updatedAt)) ||
      !hasUniqueIds(projects)) {
    throw new Error("Saved project data contains an invalid project.");
  }

  const tasks = value.tasks;
  if (!tasks.every((item) => isRecord(item) && isString(item.id) && isString(item.projectId) &&
      isString(item.title) && isString(item.description) && ["todo", "in-progress", "done"].includes(String(item.status)) &&
      ["low", "medium", "high"].includes(String(item.priority)) && isString(item.dueDate) &&
      Array.isArray(item.tags) && item.tags.every(isString) &&
      Array.isArray(item.checklist) && item.checklist.every((entry) => isRecord(entry) && isString(entry.id) && isString(entry.text) && typeof entry.done === "boolean") &&
      Array.isArray(item.links) && item.links.every(isString) && isString(item.createdAt) && isString(item.updatedAt) &&
      (item.estimate === undefined || (typeof item.estimate === "number" && Number.isFinite(item.estimate) && item.estimate >= 0)) &&
      isDateValue(item.dueDate)) || !hasUniqueIds(tasks)) {
    throw new Error("Saved project data contains an invalid task.");
  }

  const snippets = value.snippets;
  if (!snippets.every((item) => isRecord(item) && isString(item.id) &&
      (item.projectId === null || isString(item.projectId)) && isString(item.title) && isString(item.language) &&
      isString(item.code) && isString(item.explanation) && Array.isArray(item.tags) && item.tags.every(isString) &&
      (item.isFavorite === undefined || typeof item.isFavorite === "boolean") &&
      (item.additionalCodeBlocks === undefined ||
        (Array.isArray(item.additionalCodeBlocks) &&
          item.additionalCodeBlocks.every((block) => isRecord(block) && isString(block.id) &&
            isString(block.label) && isString(block.language) && isString(block.code)) &&
          hasUniqueIds(item.additionalCodeBlocks))) &&
      (item.sourceUrl === undefined || isString(item.sourceUrl)) && isString(item.createdAt) && isString(item.updatedAt)) ||
      !hasUniqueIds(snippets)) {
    throw new Error("Saved project data contains an invalid snippet.");
  }
  const normalizedSnippets = snippets.map((item) => {
    const snippet = item as Record<string, unknown>;
    return {
      ...snippet,
      isFavorite: snippet.isFavorite === true,
      additionalCodeBlocks: Array.isArray(snippet.additionalCodeBlocks) ? snippet.additionalCodeBlocks : []
    };
  });
  const resources = value.resources === undefined ? [] : value.resources;
  if (!Array.isArray(resources) || !resources.every((item) => isRecord(item) && isString(item.id) &&
      ["library", "reference"].includes(String(item.kind)) && isString(item.name) &&
      isString(item.version) && isString(item.url) && (item.url === "" || isHttpUrl(item.url)) &&
      isString(item.notes) && Array.isArray(item.tags) && item.tags.every(isString) &&
      Array.isArray(item.projectIds) && item.projectIds.every(isString) &&
      new Set(item.projectIds).size === item.projectIds.length &&
      isString(item.createdAt) && isString(item.updatedAt)) || !hasUniqueIds(resources)) {
    throw new Error("Saved project data contains an invalid library or reference.");
  }

  const projectIds = new Set(projects.map((item) => (item as { id: string }).id));
  const taskProjectById = new Map(tasks.map((item) => {
    const task = item as { id: string; projectId: string };
    return [task.id, task.projectId];
  }));
  const invalidDependencies = tasks.some((item) => {
    const task = item as { id: string; projectId: string; dependsOn?: string[] };
    return task.dependsOn?.some((id) => id === task.id || taskProjectById.get(id) !== task.projectId);
  });
  if (invalidDependencies) throw new Error("Saved project data contains an invalid task dependency.");

  const normalizedTasks = tasks.map((item) => {
    const task = item as Record<string, unknown>;
    const recurrence = task.recurrence;
    const validRecurrence = recurrence === undefined || recurrence === null ||
      (isRecord(recurrence) && ["daily", "weekly", "monthly"].includes(String(recurrence.frequency)) &&
        Number.isInteger(recurrence.interval) && Number(recurrence.interval) > 0 && Number(recurrence.interval) <= 365);
    if (!validRecurrence ||
        !isDateValue(task.dueDate) ||
        (task.startDate !== undefined && !isDateValue(task.startDate)) ||
        (isString(task.startDate) && task.startDate && task.dueDate && task.dueDate < task.startDate) ||
        (recurrence !== undefined && recurrence !== null && !task.dueDate) ||
        (task.dependsOn !== undefined && (!Array.isArray(task.dependsOn) || !task.dependsOn.every(isString)))) {
      throw new Error("Saved project data contains invalid task scheduling.");
    }
    if (task.recurrenceSourceId !== undefined && !isString(task.recurrenceSourceId)) {
      throw new Error("Saved project data contains an invalid recurring task reference.");
    }

    return {
      ...task,
      startDate: isString(task.startDate) ? task.startDate : "",
      recurrence: recurrence === undefined ? null : recurrence,
      dependsOn: Array.isArray(task.dependsOn) ? task.dependsOn : []
    };
  });

  if (tasks.some((item) => !projectIds.has((item as { projectId: string }).projectId)) ||
      snippets.some((item) => {
        const projectId = (item as { projectId: string | null }).projectId;
        return projectId !== null && !projectIds.has(projectId);
      }) ||
      resources.some((item) => (item as { projectIds: string[] }).projectIds.some((id) => !projectIds.has(id)))) {
    throw new Error("Saved project data contains a missing project reference.");
  }

  return {
    projects: projects.map((item) => {
      const project = item as Record<string, unknown>;
      return {
        ...project,
        githubUrl: isString(project.githubUrl) ? project.githubUrl : "",
        liveDemoUrl: isString(project.liveDemoUrl) ? project.liveDemoUrl : ""
      };
    }) as AppData["projects"],
    tasks: normalizedTasks as AppData["tasks"],
    snippets: normalizedSnippets as AppData["snippets"],
    resources: resources as AppData["resources"]
  };
}

function readStorage(): AppData {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    lastImportReceipt = null;
    return EMPTY_APP_DATA;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    const data = normalizeAppData(parsed);
    const storedReceipt = isRecord(parsed) ? parsed.__stashLastImport : undefined;
    lastImportReceipt = storedReceipt === undefined || storedReceipt === null
      ? null
      : parseImportReceipt(storedReceipt);
    recoveryNotice = findRecoveryKey()
      ? "Some saved data was invalid and has been recovered to an empty workspace. The original data copy is available in Data & backups."
      : storedReceipt !== undefined && storedReceipt !== null && !lastImportReceipt
        ? "The last-import undo record is invalid. Your saved project data is unchanged."
        : null;
    return data;
  } catch {
    const recoveryKey = `${RECOVERY_PREFIX}${Date.now()}`;
    window.localStorage.setItem(recoveryKey, raw);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(EMPTY_APP_DATA));
    lastImportReceipt = null;
    recoveryNotice = "Some saved data was invalid and has been recovered to an empty workspace. The original data copy is available in Data & backups.";
    return EMPTY_APP_DATA;
  }
}

function findRecoveryKey(): string | null {
  const keys = Object.keys(window.localStorage).filter((key) => key.startsWith(RECOVERY_PREFIX));
  keys.sort();
  return keys.length ? keys[keys.length - 1] : null;
}

export function getStorageRecoveryNotice(): string | null {
  if (typeof window === "undefined") return null;
  if (!recoveryNotice && findRecoveryKey()) {
    recoveryNotice = "Some saved data was invalid and has been recovered to an empty workspace. The original data copy is available in Data & backups.";
  }
  return recoveryNotice;
}

export function getRecoveredRawData(): string | null {
  if (typeof window === "undefined") return null;
  const key = findRecoveryKey();
  return key ? window.localStorage.getItem(key) : null;
}

export function getAppDataSnapshot(): AppData {
  if (typeof window === "undefined") return EMPTY_APP_DATA;
  if (!loaded) {
    snapshot = readStorage();
    loaded = true;
  }
  return snapshot;
}

export function getLastImportReceiptSnapshot(): ImportReceipt | null {
  if (typeof window === "undefined") return null;
  getAppDataSnapshot();
  return lastImportReceipt;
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

export function updateAppData(
  update: (current: AppData) => AppData,
  receipt?: ImportReceipt | null
): void {
  const next = update(getAppDataSnapshot());
  const nextReceipt = receipt === undefined ? lastImportReceipt : receipt;
  const retainedReceipt = nextReceipt && next.projects.some((project) => project.id === nextReceipt.projectId)
    ? nextReceipt
    : null;
  if (next === snapshot && retainedReceipt === lastImportReceipt) return;
  const storedData = retainedReceipt ? { ...next, __stashLastImport: retainedReceipt } : next;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(storedData));
  snapshot = next;
  lastImportReceipt = retainedReceipt;
  loaded = true;
  listeners.forEach((listener) => listener());
}

export function mergeAppData(incoming: AppData): { projects: number; tasks: number; snippets: number; resources: number } {
  const current = getAppDataSnapshot();
  const projectIds = new Set(current.projects.map((item) => item.id));
  const taskIds = new Set(current.tasks.map((item) => item.id));
  const snippetIds = new Set(current.snippets.map((item) => item.id));
  const resourceIds = new Set(current.resources.map((item) => item.id));
  const projects = incoming.projects.filter((item) => !projectIds.has(item.id));
  const availableProjectIds = new Set([...projectIds, ...projects.map((item) => item.id)]);
  const tasks = incoming.tasks.filter((item) => !taskIds.has(item.id) && availableProjectIds.has(item.projectId));
  const snippets = incoming.snippets.filter((item) => !snippetIds.has(item.id) &&
    (item.projectId === null || availableProjectIds.has(item.projectId)));
  const resources = incoming.resources.filter((item) => !resourceIds.has(item.id) &&
    item.projectIds.every((id) => availableProjectIds.has(id)));
  const counts = { projects: projects.length, tasks: tasks.length, snippets: snippets.length, resources: resources.length };

  updateAppData((data) => ({
    projects: [...projects, ...data.projects],
    tasks: [...tasks, ...data.tasks],
    snippets: [...snippets, ...data.snippets],
    resources: [...resources, ...data.resources]
  }));
  return counts;
}

export function clearAppData(): void {
  Object.keys(window.localStorage)
    .filter((key) => key === STORAGE_KEY || key.startsWith(RECOVERY_PREFIX))
    .forEach((key) => window.localStorage.removeItem(key));
  recoveryNotice = null;
  lastImportReceipt = null;
  snapshot = { projects: [], tasks: [], snippets: [], resources: [] };
  loaded = true;
  listeners.forEach((listener) => listener());
}
