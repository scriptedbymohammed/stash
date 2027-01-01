export function findDuplicateProjectName(name: string, existingNames: string[]): string | null {
  const normalizedName = normalizeProjectName(name);
  if (!normalizedName) return null;
  return existingNames.find((existingName) => normalizeProjectName(existingName) === normalizedName) ?? null;
}

function normalizeProjectName(name: string): string {
  return name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}
