import type { AppData, Project, ProjectResource, Snippet, Task } from "@/types";
import type { ImportReceipt } from "@/types/import-receipt";
import type { ProjectImportDraft } from "@/types/project-import";

export interface CreatedProjectImport {
  data: AppData;
  receipt: ImportReceipt;
}

export function createImportedProjectData(
  draft: ProjectImportDraft,
  now = new Date().toISOString(),
  createId: () => string = () => crypto.randomUUID()
): CreatedProjectImport {
  const projectId = createId();
  const project: Project = {
    id: projectId,
    name: draft.project.name,
    description: draft.project.description,
    color: "#6c63ff",
    githubUrl: draft.project.githubUrl,
    liveDemoUrl: draft.project.liveDemoUrl,
    dueDate: draft.project.deadline ?? "",
    createdAt: now,
    updatedAt: now
  };
  const taskIdByTitle = new Map(draft.tasks.map((task) => [task.title.toLowerCase(), createId()]));
  const tasks: Task[] = draft.tasks.map((task) => {
    const id = taskIdByTitle.get(task.title.toLowerCase());
    if (!id) throw new Error(`Could not create task "${task.title}".`);
    return {
      id,
      projectId,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      startDate: task.startDate ?? "",
      dueDate: task.dueDate ?? "",
      recurrence: null,
      dependsOn: task.dependsOnTitles.map((title) => {
        const dependencyId = taskIdByTitle.get(title.toLowerCase());
        if (!dependencyId) throw new Error(`Could not connect dependency "${title}".`);
        return dependencyId;
      }),
      tags: task.tags,
      estimate: task.estimateHours ?? undefined,
      checklist: task.checklist.map((text) => ({ id: createId(), text, done: false })),
      links: task.links,
      createdAt: now,
      updatedAt: now
    };
  });
  const snippets: Snippet[] = draft.snippets.map((snippet) => ({
    id: createId(),
    projectId,
    title: snippet.title,
    language: snippet.language,
    code: snippet.code,
    additionalCodeBlocks: snippet.additionalCodeBlocks.map((block) => ({
      id: createId(),
      label: block.label,
      language: block.language,
      code: block.code
    })),
    explanation: snippet.explanation,
    isFavorite: false,
    tags: snippet.tags,
    sourceUrl: snippet.sourceUrl ?? undefined,
    createdAt: now,
    updatedAt: now
  }));
  const resources: ProjectResource[] = draft.resources.map((resource) => ({
    id: createId(),
    kind: resource.kind,
    name: resource.name,
    version: resource.version,
    url: resource.url,
    notes: resource.notes,
    tags: resource.tags,
    projectIds: [projectId],
    createdAt: now,
    updatedAt: now
  }));

  return {
    data: { projects: [project], tasks, snippets, resources },
    receipt: {
      projectId,
      projectName: project.name,
      taskIds: tasks.map((task) => task.id),
      snippetIds: snippets.map((snippet) => snippet.id),
      resourceIds: resources.map((resource) => resource.id),
      importedAt: now
    }
  };
}

export function undoImportedProjectData(data: AppData, receipt: ImportReceipt): AppData {
  const taskIds = new Set(receipt.taskIds);
  const snippetIds = new Set(receipt.snippetIds);
  const resourceIds = new Set(receipt.resourceIds);
  const hasRetainedTasks = data.tasks.some((task) =>
    task.projectId === receipt.projectId && !taskIds.has(task.id)
  );
  const removeProject = !hasRetainedTasks;

  return {
    projects: removeProject
      ? data.projects.filter((project) => project.id !== receipt.projectId)
      : data.projects,
    tasks: data.tasks.filter((task) => !taskIds.has(task.id)),
    snippets: data.snippets
      .filter((snippet) => !snippetIds.has(snippet.id))
      .map((snippet) => removeProject && snippet.projectId === receipt.projectId
        ? { ...snippet, projectId: null }
        : snippet),
    resources: data.resources
      .filter((resource) => !resourceIds.has(resource.id))
      .map((resource) => removeProject ? ({
        ...resource,
        projectIds: resource.projectIds.filter((projectId) => projectId !== receipt.projectId)
      }) : resource)
  };
}
