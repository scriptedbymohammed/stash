import type { ProjectImportDraft, ProjectImportSourceMatch } from "@/types/project-import";

function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ");
}

function normalizeMarkdownText(value: string): string {
  return decodeEntities(value)
    .replace(/^\s{0,3}#{1,6}\s*/, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function findTaskSourceMatches(markdown: string, title: string): ProjectImportSourceMatch[] {
  const normalizedTitle = normalizeMarkdownText(title);
  if (!normalizedTitle) return [];

  const candidates = markdown.split(/\r?\n/).flatMap((line, index) => {
    if (!normalizeMarkdownText(line).includes(normalizedTitle)) return [];
    const heading = /^\s{0,3}#{1,6}\s/.test(line);
    const tableRow = /^\s*\|/.test(line);
    return [{
      label: heading ? "Task details" : tableRow ? "Task overview" : "Mention",
      line: index + 1,
      excerpt: line.trim().slice(0, 280)
    }];
  });
  const structured = candidates.filter((source) => source.label !== "Mention");
  return (structured.length ? structured : candidates).slice(0, 4);
}

export function attachProjectImportSources(
  draft: ProjectImportDraft,
  markdown: string
): ProjectImportDraft {
  return {
    ...draft,
    tasks: draft.tasks.map((task) => ({
      ...task,
      sourceMatches: findTaskSourceMatches(markdown, task.title)
    }))
  };
}
