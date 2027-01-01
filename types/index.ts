export type TaskStatus = "todo" | "in-progress" | "done";
export type Priority = "low" | "medium" | "high";
export type RecurrenceFrequency = "daily" | "weekly" | "monthly";

export interface TaskRecurrence {
  frequency: RecurrenceFrequency;
  interval: number;
}

export interface SnippetCodeBlock {
  id: string;
  label: string;
  language: string;
  code: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  githubUrl?: string;
  liveDemoUrl?: string;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectFormValues = Pick<Project, "name" | "description" | "color"> & {
  dueDate: string;
  githubUrl: string;
  liveDemoUrl: string;
};

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  startDate: string;
  dueDate: string;
  recurrence: TaskRecurrence | null;
  recurrenceSourceId?: string;
  dependsOn: string[];
  tags: string[];
  estimate?: number;
  checklist: ChecklistItem[];
  links: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Snippet {
  id: string;
  projectId: string | null;
  title: string;
  language: string;
  code: string;
  additionalCodeBlocks: SnippetCodeBlock[];
  explanation: string;
  isFavorite: boolean;
  tags: string[];
  sourceUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectResourceKind = "library" | "reference";

export interface ProjectResource {
  id: string;
  kind: ProjectResourceKind;
  name: string;
  version: string;
  url: string;
  notes: string;
  tags: string[];
  projectIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AppData {
  projects: Project[];
  tasks: Task[];
  snippets: Snippet[];
  resources: ProjectResource[];
}

export const EMPTY_APP_DATA: AppData = {
  projects: [],
  tasks: [],
  snippets: [],
  resources: []
};
