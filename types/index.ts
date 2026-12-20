export type TaskStatus = "todo" | "in-progress" | "done";
export type Priority = "low" | "medium" | "high";

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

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
  dueDate: string;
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
  explanation: string;
  tags: string[];
  sourceUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppData {
  projects: Project[];
  tasks: Task[];
  snippets: Snippet[];
}

export const EMPTY_APP_DATA: AppData = {
  projects: [],
  tasks: [],
  snippets: []
};
