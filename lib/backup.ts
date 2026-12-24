import { AppData } from "@/types";
import { normalizeAppData } from "@/lib/storage";

export function createBackup(data: AppData): string {
  return JSON.stringify({
    format: "stash-project-manager-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    data
  }, null, 2);
}

export function parseBackup(value: string): AppData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }

  if (typeof parsed === "object" && parsed !== null && "format" in parsed) {
    if (!("version" in parsed) || parsed.version !== 1 ||
        (parsed.format !== "stash-project-manager-backup" && parsed.format !== "orbit-project-manager-backup") ||
        !("data" in parsed)) {
      throw new Error("This backup file is not a supported Stash backup.");
    }
    return normalizeAppData(parsed.data);
  }

  return normalizeAppData(parsed);
}
