"use client";

import { FormEvent, useState } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import { ChecklistItem, Priority, Project, ProjectFormValues, ProjectResource, ProjectResourceKind, RecurrenceFrequency, Snippet, SnippetCodeBlock, Task, TaskStatus, TaskRecurrence } from "@/types";
import { Button, Input, Textarea } from "@/components/ui";
import { detectSnippetLanguage } from "@/lib/snippet-language";

const colors = ["#6c63ff", "#0ea5a4", "#f97316", "#ec4899", "#3b82f6", "#84a834"];
const languages = ["typescript", "javascript", "tsx", "jsx", "python", "css", "html", "json", "bash", "sql", "text"];

function resolveLanguage(language: string, code: string): string {
  return language === "auto" ? detectSnippetLanguage(code) : language;
}

function splitList(value: string): string[] {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function listText(items: string[]): string {
  return items.join(", ");
}

export function ProjectForm({
  initial,
  onSubmit,
  onCancel
}: {
  initial?: Project;
  onSubmit: (values: ProjectFormValues) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [color, setColor] = useState(initial?.color ?? colors[0]);
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? "");
  const [githubUrl, setGithubUrl] = useState(initial?.githubUrl ?? "");
  const [liveDemoUrl, setLiveDemoUrl] = useState(initial?.liveDemoUrl ?? "");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    onSubmit({
      name: name.trim(),
      description: description.trim(),
      color,
      dueDate,
      githubUrl: githubUrl.trim(),
      liveDemoUrl: liveDemoUrl.trim()
    });
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="form-label">Project name<Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Portfolio refresh" /></label>
      <label className="form-label">Description<Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What are you building?" rows={3} /></label>
      <label className="form-label">GitHub URL<Input type="url" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="https://github.com/you/project" /></label>
      <label className="form-label">Live demo URL<Input type="url" value={liveDemoUrl} onChange={(e) => setLiveDemoUrl(e.target.value)} placeholder="https://your-project.example" /></label>
      <label className="form-label">Deadline<Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
      <div className="form-label">Color <div className="color-options">
        {colors.map((option) => (
          <button key={option} type="button" className={`color-choice ${color === option ? "selected" : ""}`} style={{ backgroundColor: option }} aria-label={`Choose ${option}`} onClick={() => setColor(option)}>
            {color === option && <Check size={15} />}
          </button>
        ))}
      </div></div>
      <div className="form-actions"><Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit">{initial ? "Save changes" : "Create project"}</Button></div>
    </form>
  );
}

export function TaskForm({
  initial,
  projectId,
  projectTasks,
  onSubmit,
  onCancel
}: {
  initial?: Task;
  projectId: string;
  projectTasks: Task[];
  onSubmit: (values: Omit<Task, "id" | "createdAt" | "updatedAt">) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(initial?.status ?? "todo");
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? "medium");
  const [startDate, setStartDate] = useState(initial?.startDate ?? "");
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? "");
  const [recurrenceFrequency, setRecurrenceFrequency] = useState<RecurrenceFrequency | "">(initial?.recurrence?.frequency ?? "");
  const [recurrenceInterval, setRecurrenceInterval] = useState(String(initial?.recurrence?.interval ?? 1));
  const [dependsOn, setDependsOn] = useState(initial?.dependsOn ?? []);
  const [tags, setTags] = useState(listText(initial?.tags ?? []));
  const [estimate, setEstimate] = useState(initial?.estimate?.toString() ?? "");
  const [checklistText, setChecklistText] = useState((initial?.checklist ?? []).map((item) => `${item.done ? "[x] " : ""}${item.text}`).join("\n"));
  const [links, setLinks] = useState((initial?.links ?? []).join("\n"));
  const [dateError, setDateError] = useState("");

  function taskDependsOn(taskId: string, targetId: string, visited = new Set<string>()): boolean {
    if (visited.has(taskId)) return false;
    visited.add(taskId);
    const task = projectTasks.find((item) => item.id === taskId);
    return task?.dependsOn.some((dependencyId) =>
      dependencyId === targetId || taskDependsOn(dependencyId, targetId, visited)
    ) ?? false;
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    if (startDate && dueDate && dueDate < startDate) {
      setDateError("The due date must be on or after the start date.");
      return;
    }
    if (recurrenceFrequency && !dueDate) {
      setDateError("Add a due date before setting a repeat schedule.");
      return;
    }
    setDateError("");
    const checklist: ChecklistItem[] = checklistText.split("\n").map((line, index) => {
      const done = /^\s*\[x\]\s*/i.test(line);
      return {
        id: initial?.checklist[index]?.id ?? crypto.randomUUID(),
        text: line.replace(/^\s*\[x\]\s*/i, "").trim(),
        done
      };
    }).filter((item) => item.text);
    onSubmit({
      projectId,
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      startDate,
      dueDate,
      recurrence: recurrenceFrequency ? {
        frequency: recurrenceFrequency,
        interval: Math.max(1, Number(recurrenceInterval) || 1)
      } satisfies TaskRecurrence : null,
      dependsOn,
      tags: splitList(tags),
      estimate: estimate ? Number(estimate) : undefined,
      checklist,
      links: links.split("\n").map((link) => link.trim()).filter(Boolean)
    });
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="form-label">Title<Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to get done?" /></label>
      <label className="form-label">Description<Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Add a little more context..." /></label>
      <div className="form-grid">
        <label className="form-label">Status<select className="field" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}><option value="todo">To do</option><option value="in-progress">In progress</option><option value="done">Done</option></select></label>
        <label className="form-label">Priority<select className="field" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
      </div>
      <div className="form-grid">
        <label className="form-label">Start date<Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></label>
        <label className="form-label">Due date<Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
      </div>
      {dateError && <p className="form-error" role="alert">{dateError}</p>}
      <div className="form-grid">
        <label className="form-label">Repeat<select className="field" value={recurrenceFrequency} onChange={(e) => setRecurrenceFrequency(e.target.value as RecurrenceFrequency | "")}><option value="">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
        {recurrenceFrequency && <label className="form-label">Repeat interval<Input type="number" min="1" max="365" value={recurrenceInterval} onChange={(e) => setRecurrenceInterval(e.target.value)} /></label>}
      </div>
      {projectTasks.length > 0 && <fieldset className="dependency-fieldset">
        <legend className="form-label">Depends on <span className="label-hint">Mark tasks that must be completed first</span></legend>
        <div className="dependency-list">
          {projectTasks.filter((task) => task.id !== initial?.id && !(initial && taskDependsOn(task.id, initial.id))).map((task) => (
            <label key={task.id} className="dependency-option"><input type="checkbox" checked={dependsOn.includes(task.id)} onChange={(event) => setDependsOn((current) => event.target.checked ? [...current, task.id] : current.filter((id) => id !== task.id))} /><span>{task.title}</span></label>
          ))}
          {!projectTasks.some((task) => task.id !== initial?.id && !(initial && taskDependsOn(task.id, initial.id))) && <span className="label-hint">No other tasks are available.</span>}
        </div>
      </fieldset>}
      <div className="form-grid">
        <label className="form-label">Estimate (hours)<Input type="number" min="0" step="0.5" value={estimate} onChange={(e) => setEstimate(e.target.value)} placeholder="Optional" /></label>
      </div>
      <label className="form-label">Tags <span className="label-hint">comma separated</span><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="frontend, research" /></label>
      <label className="form-label">Checklist <span className="label-hint">one item per line; prefix [x] for done</span><Textarea value={checklistText} onChange={(e) => setChecklistText(e.target.value)} rows={3} placeholder={"Sketch ideas\n[x] Review requirements"} /></label>
      <label className="form-label">Links <span className="label-hint">one URL per line</span><Textarea value={links} onChange={(e) => setLinks(e.target.value)} rows={2} placeholder="https://..." /></label>
      <div className="form-actions"><Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit">{initial ? "Save changes" : "Create task"}</Button></div>
    </form>
  );
}

export function SnippetForm({
  initial,
  projectId,
  projects,
  allowProjectSelect = false,
  onSubmit,
  onCancel
}: {
  initial?: Snippet;
  projectId: string | null;
  projects: Project[];
  allowProjectSelect?: boolean;
  onSubmit: (values: Omit<Snippet, "id" | "createdAt" | "updatedAt">) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [language, setLanguage] = useState(initial?.language ?? "auto");
  const [code, setCode] = useState(initial?.code ?? "");
  const [additionalCodeBlocks, setAdditionalCodeBlocks] = useState<SnippetCodeBlock[]>(initial?.additionalCodeBlocks ?? []);
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [isFavorite, setIsFavorite] = useState(initial?.isFavorite ?? false);
  const [tags, setTags] = useState(listText(initial?.tags ?? []));
  const [sourceUrl, setSourceUrl] = useState(initial?.sourceUrl ?? "");
  const [selectedProject, setSelectedProject] = useState(projectId ?? "");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !code.trim()) return;
    onSubmit({
      projectId: allowProjectSelect ? selectedProject || null : projectId,
      title: title.trim(),
      language: resolveLanguage(language, code),
      code,
      additionalCodeBlocks: additionalCodeBlocks.filter((block) => block.code.trim()).map((block, index) => ({
        ...block,
        label: block.label.trim() || `Code block ${index + 2}`,
        language: resolveLanguage(block.language, block.code)
      })),
      explanation: explanation.trim(),
      isFavorite,
      tags: splitList(tags),
      sourceUrl: sourceUrl.trim() || undefined
    });
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="form-label">Title<Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A useful pattern or solution" /></label>
      {allowProjectSelect && <label className="form-label">Project<select className="field" value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)}><option value="">Standalone note</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>}
      <label className="form-label">Language <span className="label-hint">Choose a language or detect it from your code</span><select className="field" value={language} onChange={(e) => setLanguage(e.target.value)}><option value="auto">Auto-detect</option>{languages.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      <label className="form-label">Code<textarea className="field code-editor" required value={code} onChange={(e) => setCode(e.target.value)} rows={8} spellCheck={false} placeholder="Paste or write a code snippet..." /></label>
      <div className="snippet-extra-blocks">
        <div className="snippet-blocks-heading"><span>Additional code blocks</span><Button type="button" variant="secondary" size="sm" onClick={() => setAdditionalCodeBlocks((blocks) => [...blocks, { id: crypto.randomUUID(), label: `Code block ${blocks.length + 2}`, language: "auto", code: "" }])}><Plus size={14} />Add block</Button></div>
        {additionalCodeBlocks.map((block, index) => (
          <fieldset className="snippet-code-block-editor" key={block.id}>
            <legend>Code block {index + 2}</legend>
            <Button type="button" variant="ghost" size="sm" className="icon-button" aria-label={`Remove code block ${index + 2}`} title={`Remove code block ${index + 2}`} onClick={() => setAdditionalCodeBlocks((blocks) => blocks.filter((item) => item.id !== block.id))}><Trash2 size={15} /></Button>
            <label className="form-label">Block label<Input value={block.label} onChange={(event) => setAdditionalCodeBlocks((blocks) => blocks.map((item) => item.id === block.id ? { ...item, label: event.target.value } : item))} /></label>
            <label className="form-label">Language<select className="field" value={block.language} onChange={(event) => setAdditionalCodeBlocks((blocks) => blocks.map((item) => item.id === block.id ? { ...item, language: event.target.value } : item))}><option value="auto">Auto-detect</option>{languages.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <label className="form-label">Code<textarea className="field code-editor" aria-label={`Code for block ${index + 2}`} value={block.code} onChange={(event) => setAdditionalCodeBlocks((blocks) => blocks.map((item) => item.id === block.id ? { ...item, code: event.target.value } : item))} rows={5} spellCheck={false} /></label>
          </fieldset>
        ))}
      </div>
      <label className="form-label">What did you learn? <span className="label-hint">Markdown supported</span><Textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={4} placeholder="Explain what it does and why it works... Use **bold**, lists, links, or inline code." /></label>
      <label className="snippet-favorite-field"><input type="checkbox" checked={isFavorite} onChange={(event) => setIsFavorite(event.target.checked)} />Save as a favorite</label>
      <label className="form-label">Tags <span className="label-hint">comma separated</span><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="react, hooks" /></label>
      <label className="form-label">Source URL <span className="label-hint">optional</span><Input type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://..." /></label>
      <div className="form-actions"><Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit">{initial ? "Save changes" : "Save snippet"}</Button></div>
    </form>
  );
}

export function ProjectResourceForm({
  initial,
  projects,
  initialProjectIds = [],
  onSubmit,
  onCancel
}: {
  initial?: ProjectResource;
  projects: Project[];
  initialProjectIds?: string[];
  onSubmit: (values: Omit<ProjectResource, "id" | "createdAt" | "updatedAt">) => void;
  onCancel: () => void;
}) {
  const [kind, setKind] = useState<ProjectResourceKind>(initial?.kind ?? "library");
  const [name, setName] = useState(initial?.name ?? "");
  const [version, setVersion] = useState(initial?.version ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [tags, setTags] = useState(listText(initial?.tags ?? []));
  const [projectIds, setProjectIds] = useState(initial?.projectIds ?? initialProjectIds);
  const [urlError, setUrlError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    const trimmedUrl = url.trim();
    if (trimmedUrl) {
      try {
        const protocol = new URL(trimmedUrl).protocol;
        if (protocol !== "http:" && protocol !== "https:") throw new Error();
      } catch {
        setUrlError("Enter a valid http or https URL.");
        return;
      }
    }
    setUrlError("");
    onSubmit({
      kind,
      name: name.trim(),
      version: kind === "library" ? version.trim() : "",
      url: trimmedUrl,
      notes: notes.trim(),
      tags: splitList(tags),
      projectIds
    });
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="form-label">Resource type<select className="field" value={kind} onChange={(event) => setKind(event.target.value as ProjectResourceKind)}><option value="library">Library / package</option><option value="reference">Reference</option></select></label>
      <label className="form-label">{kind === "library" ? "Library or package name" : "Reference name"}<Input required value={name} onChange={(event) => setName(event.target.value)} placeholder={kind === "library" ? "e.g. React" : "e.g. API documentation"} /></label>
      {kind === "library" && <label className="form-label">Version <span className="label-hint">optional</span><Input value={version} onChange={(event) => setVersion(event.target.value)} placeholder="e.g. 19.0.0" /></label>}
      <label className="form-label">URL <span className="label-hint">optional; http or https</span><Input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://..." /></label>
      {urlError && <p className="form-error" role="alert">{urlError}</p>}
      <label className="form-label">Notes<Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} placeholder="What is it used for?" /></label>
      <label className="form-label">Tags <span className="label-hint">comma separated</span><Input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="frontend, api, docs" /></label>
      <fieldset className="resource-projects-fieldset">
        <legend className="form-label">Use in projects</legend>
        <p className="label-hint">Select every project where this library or reference is useful.</p>
        {projects.length
          ? <div className="resource-project-options">{projects.map((project) => <label className="dependency-option" key={project.id}><input type="checkbox" checked={projectIds.includes(project.id)} onChange={(event) => setProjectIds((current) => event.target.checked ? [...current, project.id] : current.filter((id) => id !== project.id))} /><span>{project.name}</span></label>)}</div>
          : <p className="label-hint">No projects yet. You can save this in the shared catalog and assign it later.</p>}
      </fieldset>
      <div className="form-actions"><Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit">{initial ? "Save changes" : "Add resource"}</Button></div>
    </form>
  );
}

export function QuickAdd({
  onAdd
}: {
  onAdd: (title: string) => void;
}) {
  const [title, setTitle] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    onAdd(title.trim());
    setTitle("");
  }
  return (
    <form className="quick-add" onSubmit={submit}>
      <Plus size={18} />
      <input aria-label="Quick add task" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a task quickly... press Enter" />
      {title && <button type="button" className="quick-clear" aria-label="Clear task title" onClick={() => setTitle("")}><X size={15} /></button>}
    </form>
  );
}
