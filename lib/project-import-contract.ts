import type { Priority, ProjectResourceKind, TaskStatus } from "@/types";
import type {
  ProjectImportDraft,
  ProjectImportResource,
  ProjectImportSnippet,
  ProjectImportSnippetBlock,
  ProjectImportSourceMatch,
  ProjectImportTask
} from "@/types/project-import";

export const projectImportJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["project", "tasks", "snippets", "resources", "warnings"],
  properties: {
    project: {
      type: "object",
      additionalProperties: false,
      required: ["name", "description", "deadline", "githubUrl", "liveDemoUrl"],
      properties: {
        name: { type: "string" },
        description: { type: "string" },
        deadline: { type: ["string", "null"] },
        githubUrl: { type: ["string", "null"] },
        liveDemoUrl: { type: ["string", "null"] }
      }
    },
    tasks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "sourceRef", "title", "description", "status", "priority", "estimateHours",
          "startDate", "dueDate", "tags", "checklist", "dependsOnTitles", "links"
        ],
        properties: {
          sourceRef: { type: "string" },
          title: { type: "string" },
          description: { type: "string" },
          status: { type: "string", enum: ["todo", "in-progress", "done"] },
          priority: { type: "string", enum: ["low", "medium", "high"] },
          estimateHours: { type: ["number", "null"] },
          startDate: { type: ["string", "null"] },
          dueDate: { type: ["string", "null"] },
          tags: { type: "array", items: { type: "string" } },
          checklist: { type: "array", items: { type: "string" } },
          dependsOnTitles: { type: "array", items: { type: "string" } },
          links: { type: "array", items: { type: "string" } }
        }
      }
    },
    snippets: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "language", "code", "additionalCodeBlocks", "explanation", "tags", "sourceUrl"],
        properties: {
          title: { type: "string" },
          language: { type: "string" },
          code: { type: "string" },
          additionalCodeBlocks: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["label", "language", "code"],
              properties: {
                label: { type: "string" },
                language: { type: "string" },
                code: { type: "string" }
              }
            }
          },
          explanation: { type: "string" },
          tags: { type: "array", items: { type: "string" } },
          sourceUrl: { type: ["string", "null"] }
        }
      }
    },
    resources: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "name", "version", "url", "notes", "tags"],
        properties: {
          kind: { type: "string", enum: ["library", "reference"] },
          name: { type: "string" },
          version: { type: "string" },
          url: { type: "string" },
          notes: { type: "string" },
          tags: { type: "array", items: { type: "string" } }
        }
      }
    },
    warnings: { type: "array", items: { type: "string" } }
  }
} as const;

export class ProjectImportValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProjectImportValidationError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredText(value: unknown, label: string, maxLength = 10000): string {
  if (typeof value !== "string" || value.length > maxLength) {
    throw new ProjectImportValidationError(`${label} must be text no longer than ${maxLength} characters.`);
  }
  return value.trim();
}

function preservedText(value: unknown, label: string, maxLength: number): string {
  if (typeof value !== "string" || value.length > maxLength) {
    throw new ProjectImportValidationError(`${label} must be text no longer than ${maxLength} characters.`);
  }
  return value;
}

function textList(value: unknown, label: string, limit = 100): string[] {
  if (!Array.isArray(value) || value.length > limit) {
    throw new ProjectImportValidationError(`${label} must be a list with no more than ${limit} entries.`);
  }
  return value.map((item, index) => requiredText(item, `${label} item ${index + 1}`, 2000)).filter(Boolean);
}

function validDate(value: unknown, label: string): string | null {
  if (value === null) return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ProjectImportValidationError(`${label} must be an ISO date or null.`);
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new ProjectImportValidationError(`${label} is not a valid date.`);
  }
  return value;
}

function validHttpUrl(value: unknown, label: string, allowEmpty = false): string {
  if (typeof value !== "string" || (value === "" && !allowEmpty)) {
    throw new ProjectImportValidationError(`${label} must be a valid HTTP or HTTPS URL.`);
  }
  if (!value && allowEmpty) return "";
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return value;
  } catch {
    // The validation error below is the user-facing result.
  }
  throw new ProjectImportValidationError(`${label} must be a valid HTTP or HTTPS URL.`);
}

function parseSnippetBlock(value: unknown, label: string): ProjectImportSnippetBlock {
  if (!isRecord(value)) throw new ProjectImportValidationError(`${label} is invalid.`);
  return {
    label: requiredText(value.label, `${label} label`, 200),
    language: requiredText(value.language, `${label} language`, 100),
    code: preservedText(value.code, `${label} code`, 50000)
  };
}

function parseSourceMatches(value: unknown, label: string): ProjectImportSourceMatch[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 4) {
    throw new ProjectImportValidationError(`${label} source references are invalid.`);
  }
  return value.map((item, index) => {
    if (!isRecord(item) ||
        (item.label !== "Task details" && item.label !== "Task overview" && item.label !== "Mention") ||
        !Number.isInteger(item.line) || Number(item.line) < 1) {
      throw new ProjectImportValidationError(`${label} source reference ${index + 1} is invalid.`);
    }
    return {
      label: item.label,
      line: Number(item.line),
      excerpt: preservedText(item.excerpt, `${label} source excerpt`, 280)
    };
  });
}

export function validateProjectImport(value: unknown): ProjectImportDraft {
  if (!isRecord(value) || !isRecord(value.project) ||
      !Array.isArray(value.tasks) || !Array.isArray(value.snippets) ||
      !Array.isArray(value.resources) || !Array.isArray(value.warnings)) {
    throw new ProjectImportValidationError("The AI response is missing required project sections.");
  }

  const project = {
    name: requiredText(value.project.name, "Project name", 200),
    description: requiredText(value.project.description, "Project description", 5000),
    deadline: validDate(value.project.deadline, "Project deadline"),
    githubUrl: value.project.githubUrl === null
      ? ""
      : validHttpUrl(value.project.githubUrl, "Project GitHub URL", true),
    liveDemoUrl: value.project.liveDemoUrl === null
      ? ""
      : validHttpUrl(value.project.liveDemoUrl, "Project live demo URL", true)
  };
  if (!project.name) throw new ProjectImportValidationError("The project name cannot be empty.");

  if (value.tasks.length === 0 || value.tasks.length > 250) {
    throw new ProjectImportValidationError("The project must contain between 1 and 250 tasks.");
  }

  const tasks: ProjectImportTask[] = value.tasks.map((item, index) => {
    const label = `Task ${index + 1}`;
    if (!isRecord(item)) throw new ProjectImportValidationError(`${label} is invalid.`);
    const status = item.status;
    const priority = item.priority;
    if (status !== "todo" && status !== "in-progress" && status !== "done") {
      throw new ProjectImportValidationError(`${label} has an unsupported status.`);
    }
    if (priority !== "low" && priority !== "medium" && priority !== "high") {
      throw new ProjectImportValidationError(`${label} has an unsupported priority.`);
    }
    const estimateHours = item.estimateHours;
    if (estimateHours !== null &&
        (typeof estimateHours !== "number" || !Number.isFinite(estimateHours) || estimateHours < 0 || estimateHours > 10000)) {
      throw new ProjectImportValidationError(`${label} has an invalid estimate.`);
    }
    const startDate = validDate(item.startDate, `${label} start date`);
    const dueDate = validDate(item.dueDate, `${label} due date`);
    if (startDate && dueDate && dueDate < startDate) {
      throw new ProjectImportValidationError(`${label} is due before its start date.`);
    }
    if (!Array.isArray(item.links)) {
      throw new ProjectImportValidationError(`${label} links must be a list.`);
    }
    const title = requiredText(item.title, `${label} title`, 300);
    if (!title) throw new ProjectImportValidationError(`${label} needs a title.`);
    return {
      sourceRef: requiredText(item.sourceRef, `${label} source reference`, 100),
      title,
      description: requiredText(item.description, `${label} description`, 5000),
      status: status as TaskStatus,
      priority: priority as Priority,
      estimateHours,
      startDate,
      dueDate,
      tags: textList(item.tags, `${label} tags`, 50),
      checklist: textList(item.checklist, `${label} checklist`, 100),
      dependsOnTitles: textList(item.dependsOnTitles, `${label} dependencies`, 50),
      links: item.links.map((link, linkIndex) => validHttpUrl(link, `${label} link ${linkIndex + 1}`)),
      sourceMatches: parseSourceMatches(item.sourceMatches, label)
    };
  });

  const sourceRefs = new Set<string>();
  const taskTitles = new Map<string, ProjectImportTask>();
  for (const task of tasks) {
    const sourceRef = task.sourceRef.toLowerCase();
    const normalizedTitle = task.title.toLowerCase();
    if (!task.sourceRef || sourceRefs.has(sourceRef)) {
      throw new ProjectImportValidationError("Each task needs a unique source reference.");
    }
    if (taskTitles.has(normalizedTitle)) {
      throw new ProjectImportValidationError(`Task title "${task.title}" is duplicated; review the AI preview.`);
    }
    sourceRefs.add(sourceRef);
    taskTitles.set(normalizedTitle, task);
  }

  const dependencies = new Map<string, string[]>();
  for (const task of tasks) {
    const taskKey = task.title.toLowerCase();
    const dependencyKeys = task.dependsOnTitles.map((title) => title.toLowerCase());
    if (new Set(dependencyKeys).size !== dependencyKeys.length) {
      throw new ProjectImportValidationError(`Task "${task.title}" lists a dependency more than once.`);
    }
    for (const dependencyKey of dependencyKeys) {
      const dependency = taskTitles.get(dependencyKey);
      if (!dependency) {
        throw new ProjectImportValidationError(`Task "${task.title}" depends on missing task "${dependencyKey}".`);
      }
      if (dependencyKey === taskKey) {
        throw new ProjectImportValidationError(`Task "${task.title}" cannot depend on itself.`);
      }
      if (task.status === "done" && dependency.status !== "done") {
        throw new ProjectImportValidationError(`Completed task "${task.title}" has an incomplete dependency.`);
      }
    }
    dependencies.set(taskKey, dependencyKeys);
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  function visit(taskTitle: string): void {
    if (visiting.has(taskTitle)) {
      throw new ProjectImportValidationError("Task dependencies contain a cycle.");
    }
    if (visited.has(taskTitle)) return;
    visiting.add(taskTitle);
    dependencies.get(taskTitle)?.forEach(visit);
    visiting.delete(taskTitle);
    visited.add(taskTitle);
  }
  tasks.forEach((task) => visit(task.title.toLowerCase()));

  if (value.snippets.length > 100) throw new ProjectImportValidationError("The import contains too many snippets.");
  const snippets: ProjectImportSnippet[] = value.snippets.map((item, index) => {
    const label = `Snippet ${index + 1}`;
    if (!isRecord(item) || !Array.isArray(item.additionalCodeBlocks)) {
      throw new ProjectImportValidationError(`${label} is invalid.`);
    }
    const title = requiredText(item.title, `${label} title`, 300);
    const language = requiredText(item.language, `${label} language`, 100);
    const code = preservedText(item.code, `${label} code`, 50000);
    if (!title || !language || !code.trim()) throw new ProjectImportValidationError(`${label} needs a title, language, and code.`);
    const sourceUrl = item.sourceUrl === null || item.sourceUrl === "" ? null : validHttpUrl(item.sourceUrl, `${label} source URL`);
    return {
      title,
      language,
      code,
      additionalCodeBlocks: item.additionalCodeBlocks.map((block, blockIndex) =>
        parseSnippetBlock(block, `${label} code block ${blockIndex + 1}`)),
      explanation: requiredText(item.explanation, `${label} explanation`, 5000),
      tags: textList(item.tags, `${label} tags`, 50),
      sourceUrl
    };
  });

  if (value.resources.length > 200) throw new ProjectImportValidationError("The import contains too many resources.");
  const resources: ProjectImportResource[] = value.resources.map((item, index) => {
    const label = `Resource ${index + 1}`;
    if (!isRecord(item) || (item.kind !== "library" && item.kind !== "reference")) {
      throw new ProjectImportValidationError(`${label} is invalid.`);
    }
    const name = requiredText(item.name, `${label} name`, 300);
    if (!name) throw new ProjectImportValidationError(`${label} needs a name.`);
    return {
      kind: item.kind as ProjectResourceKind,
      name,
      version: requiredText(item.version, `${label} version`, 100),
      url: validHttpUrl(item.url, `${label} URL`, true),
      notes: requiredText(item.notes, `${label} notes`, 5000),
      tags: textList(item.tags, `${label} tags`, 50)
    };
  });

  return {
    project,
    tasks,
    snippets,
    resources,
    warnings: textList(value.warnings, "Warnings", 100)
  };
}
