"use client";

import { FormEvent, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { ChecklistItem, Priority, Project, Snippet, Task, TaskStatus } from "@/types";
import { Button, Input, Textarea } from "@/components/ui";

const colors = ["#6c63ff", "#0ea5a4", "#f97316", "#ec4899", "#3b82f6", "#84a834"];
const languages = ["typescript", "javascript", "tsx", "jsx", "python", "css", "html", "json", "bash", "sql", "text"];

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
  onSubmit: (values: Pick<Project, "name" | "description" | "color">) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [color, setColor] = useState(initial?.color ?? colors[0]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), description: description.trim(), color });
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="form-label">Project name<Input autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Portfolio refresh" /></label>
      <label className="form-label">Description<Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What are you building?" rows={3} /></label>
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
  onSubmit,
  onCancel
}: {
  initial?: Task;
  projectId: string;
  onSubmit: (values: Omit<Task, "id" | "createdAt" | "updatedAt">) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [status, setStatus] = useState<TaskStatus>(initial?.status ?? "todo");
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? "medium");
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? "");
  const [tags, setTags] = useState(listText(initial?.tags ?? []));
  const [estimate, setEstimate] = useState(initial?.estimate?.toString() ?? "");
  const [checklistText, setChecklistText] = useState((initial?.checklist ?? []).map((item) => `${item.done ? "[x] " : ""}${item.text}`).join("\n"));
  const [links, setLinks] = useState((initial?.links ?? []).join("\n"));

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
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
      dueDate,
      tags: splitList(tags),
      estimate: estimate ? Number(estimate) : undefined,
      checklist,
      links: links.split("\n").map((link) => link.trim()).filter(Boolean)
    });
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="form-label">Title<Input autoFocus required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to get done?" /></label>
      <label className="form-label">Description<Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Add a little more context..." /></label>
      <div className="form-grid">
        <label className="form-label">Status<select className="field" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}><option value="todo">To do</option><option value="in-progress">In progress</option><option value="done">Done</option></select></label>
        <label className="form-label">Priority<select className="field" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
      </div>
      <div className="form-grid">
        <label className="form-label">Due date<Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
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
  const [language, setLanguage] = useState(initial?.language ?? "typescript");
  const [code, setCode] = useState(initial?.code ?? "");
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [tags, setTags] = useState(listText(initial?.tags ?? []));
  const [sourceUrl, setSourceUrl] = useState(initial?.sourceUrl ?? "");
  const [selectedProject, setSelectedProject] = useState(projectId ?? "");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !code.trim()) return;
    onSubmit({
      projectId: allowProjectSelect ? selectedProject || null : projectId,
      title: title.trim(),
      language,
      code,
      explanation: explanation.trim(),
      tags: splitList(tags),
      sourceUrl: sourceUrl.trim() || undefined
    });
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      <label className="form-label">Title<Input autoFocus required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A useful pattern or solution" /></label>
      {allowProjectSelect && <label className="form-label">Project<select className="field" value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)}><option value="">Standalone note</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>}
      <label className="form-label">Language<select className="field" value={language} onChange={(e) => setLanguage(e.target.value)}>{languages.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      <label className="form-label">Code<textarea className="field code-editor" required value={code} onChange={(e) => setCode(e.target.value)} rows={8} spellCheck={false} placeholder="Paste or write a code snippet..." /></label>
      <label className="form-label">What did you learn?<Textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={3} placeholder="Explain what it does and why it works..." /></label>
      <label className="form-label">Tags <span className="label-hint">comma separated</span><Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="react, hooks" /></label>
      <label className="form-label">Source URL <span className="label-hint">optional</span><Input type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://..." /></label>
      <div className="form-actions"><Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button><Button type="submit">{initial ? "Save changes" : "Save snippet"}</Button></div>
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
