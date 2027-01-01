import type { Priority, ProjectResourceKind, TaskStatus } from "@/types";

export interface ProjectImportSourceMatch {
  label: string;
  line: number;
  excerpt: string;
}

export interface ProjectImportTask {
  sourceRef: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  estimateHours: number | null;
  startDate: string | null;
  dueDate: string | null;
  tags: string[];
  checklist: string[];
  dependsOnTitles: string[];
  links: string[];
  sourceMatches?: ProjectImportSourceMatch[];
}

export interface ProjectImportSnippetBlock {
  label: string;
  language: string;
  code: string;
}

export interface ProjectImportSnippet {
  title: string;
  language: string;
  code: string;
  additionalCodeBlocks: ProjectImportSnippetBlock[];
  explanation: string;
  tags: string[];
  sourceUrl: string | null;
}

export interface ProjectImportResource {
  kind: ProjectResourceKind;
  name: string;
  version: string;
  url: string;
  notes: string;
  tags: string[];
}

export interface ProjectImportDraft {
  project: {
    name: string;
    description: string;
    deadline: string | null;
    githubUrl: string;
    liveDemoUrl: string;
  };
  tasks: ProjectImportTask[];
  snippets: ProjectImportSnippet[];
  resources: ProjectImportResource[];
  warnings: string[];
}
