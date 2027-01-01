"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { FileUp, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { ProjectImportDraft, ProjectImportResource, ProjectImportSnippet, ProjectImportTask } from "@/types/project-import";
import { validateProjectImport } from "@/lib/project-import-contract";
import { findDuplicateProjectName } from "@/lib/project-import-duplicates";
import { Button, Input, Modal, Textarea } from "@/components/ui";

function splitCommaList(value: string): string[] {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function updateAt<T>(items: T[], index: number, update: (item: T) => T): T[] {
  return items.map((item, itemIndex) => itemIndex === index ? update(item) : item);
}

export function MarkdownProjectImport({
  existingProjectNames,
  onImport,
  onClose
}: {
  existingProjectNames: string[];
  onImport: (draft: ProjectImportDraft) => void;
  onClose: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [draft, setDraft] = useState<ProjectImportDraft | null>(null);
  const [generating, setGenerating] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!generating) return;

    const startedAt = Date.now();
    const interval = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [generating]);

  async function generatePreview(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setError("Choose a Markdown file first.");
      return;
    }

    setElapsedSeconds(0);
    setGenerating(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/project-import", { method: "POST", body });
      let result: unknown;
      try {
        result = await response.json();
      } catch {
        throw new Error("The import service returned an unreadable response.");
      }
      if (!response.ok) {
        const message = typeof result === "object" && result !== null && "error" in result &&
          typeof result.error === "string" ? result.error : "The project draft could not be generated.";
        throw new Error(message);
      }
      if (typeof result !== "object" || result === null || !("draft" in result)) {
        throw new Error("The import service returned an invalid project draft.");
      }
      setDraft(validateProjectImport(result.draft));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The project draft could not be generated.");
    } finally {
      setGenerating(false);
    }
  }

  function chooseAnotherFile() {
    setDraft(null);
    setError("");
    setFile(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  function updateTask(index: number, values: Partial<ProjectImportTask>) {
    setDraft((current) => current ? {
      ...current,
      tasks: updateAt(current.tasks, index, (task) => ({ ...task, ...values }))
    } : current);
  }

  function updateSnippet(index: number, values: Partial<ProjectImportSnippet>) {
    setDraft((current) => current ? {
      ...current,
      snippets: updateAt(current.snippets, index, (snippet) => ({ ...snippet, ...values }))
    } : current);
  }

  function updateResource(index: number, values: Partial<ProjectImportResource>) {
    setDraft((current) => current ? {
      ...current,
      resources: updateAt(current.resources, index, (resource) => ({ ...resource, ...values }))
    } : current);
  }

  function addTask() {
    setDraft((current) => current ? {
      ...current,
      tasks: [...current.tasks, {
        sourceRef: `manual-${crypto.randomUUID()}`,
        title: "",
        description: "",
        status: "todo",
        priority: "medium",
        estimateHours: null,
        startDate: null,
        dueDate: null,
        tags: [],
        checklist: [],
        dependsOnTitles: [],
        links: []
      }]
    } : current);
  }

  function addSnippet() {
    setDraft((current) => current ? {
      ...current,
      snippets: [...current.snippets, {
        title: "",
        language: "text",
        code: "",
        additionalCodeBlocks: [],
        explanation: "",
        tags: [],
        sourceUrl: null
      }]
    } : current);
  }

  function addResource() {
    setDraft((current) => current ? {
      ...current,
      resources: [...current.resources, {
        kind: "reference",
        name: "",
        version: "",
        url: "",
        notes: "",
        tags: []
      }]
    } : current);
  }

  function confirmImport() {
    if (!draft) return;
    setError("");
    try {
      onImport(validateProjectImport(draft));
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The project could not be saved.");
    }
  }

  const totals = useMemo(() => draft ? {
    hours: draft.tasks.reduce((sum, task) => sum + (task.estimateHours ?? 0), 0),
    checklist: draft.tasks.reduce((sum, task) => sum + task.checklist.length, 0)
  } : null, [draft]);
  const duplicateProjectName = draft
    ? findDuplicateProjectName(draft.project.name, existingProjectNames)
    : null;

  return (
    <Modal
      title={draft ? "Review project import" : "Import from Markdown"}
      description={draft
        ? "Review and edit the AI draft. Nothing is saved until you confirm."
        : "Upload a project brief in Markdown to generate a project draft."}
      onClose={onClose}
      xwide
    >
      {!draft ? <form className="form-stack" onSubmit={generatePreview}>
        <p className="import-template-link"><a href="/project-import-template.md" download>Download the Markdown template</a></p>
        <label className="form-label">Markdown file
          <input
            ref={fileInput}
            className="field"
            type="file"
            accept=".md,.markdown,text/markdown,text/plain"
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
              setFile(event.target.files?.[0] ?? null);
              setError("");
            }}
          />
        </label>
        <p className="import-hint">Vercel Deployment Protection controls access to this site and its import API. The uploaded file is sent to the configured AI provider.</p>
        {file && <p className="import-file-name"><FileUp size={15} />{file.name}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {generating && <div className="import-progress" role="status" aria-live="polite">
          <LoaderCircle size={16} className="import-progress-icon" />
          <span>Generating preview · {elapsedSeconds}s</span>
          {elapsedSeconds >= 10 && <small>Large briefs or provider retries can take longer.</small>}
        </div>}
        <div className="form-actions">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!file || generating}>{generating ? "Generating preview..." : "Generate preview"}</Button>
        </div>
      </form> : <div className="import-review">
        <div className="import-summary" aria-label="Import summary">
          <span><strong>{draft.tasks.length}</strong> tasks</span>
          <span><strong>{totals?.hours ?? 0}</strong> estimated hours</span>
          <span><strong>{totals?.checklist ?? 0}</strong> checklist items</span>
          <span><strong>{draft.snippets.length}</strong> snippets</span>
          <span><strong>{draft.resources.length}</strong> resources</span>
        </div>

        {draft.warnings.length > 0 && <section className="import-warnings" aria-label="Import warnings">
          <h3>Review these details</h3>
          <ul>{draft.warnings.map((warning, index) => <li key={`${warning}-${index}`}>{warning}</li>)}</ul>
        </section>}

        <section className="import-section">
          <h3>Project</h3>
          <label className="form-label">Name<Input value={draft.project.name} onChange={(event) => setDraft({ ...draft, project: { ...draft.project, name: event.target.value } })} /></label>
          {duplicateProjectName && <div className="import-duplicate-warning" role="alert">
            A project named “{duplicateProjectName}” already exists. You can cancel this import or continue with a separate duplicate project.
          </div>}
          <label className="form-label">Description<Textarea rows={2} value={draft.project.description} onChange={(event) => setDraft({ ...draft, project: { ...draft.project, description: event.target.value } })} /></label>
          <label className="form-label">GitHub URL<Input type="url" value={draft.project.githubUrl} onChange={(event) => setDraft({ ...draft, project: { ...draft.project, githubUrl: event.target.value } })} placeholder="https://github.com/you/project" /></label>
          <label className="form-label">Live demo URL<Input type="url" value={draft.project.liveDemoUrl} onChange={(event) => setDraft({ ...draft, project: { ...draft.project, liveDemoUrl: event.target.value } })} placeholder="https://your-project.example" /></label>
          <label className="form-label">Deadline<Input type="date" value={draft.project.deadline ?? ""} onChange={(event) => setDraft({ ...draft, project: { ...draft.project, deadline: event.target.value || null } })} /></label>
        </section>

        <section className="import-section">
          <div className="import-section-heading"><h3>Tasks</h3><Button type="button" variant="secondary" size="sm" onClick={addTask}><Plus size={14} />Add task</Button></div>
          <div className="import-item-list">
            {draft.tasks.map((task, index) => <details className="import-item" key={task.sourceRef} open={index === 0}>
              <summary><span>{task.title || "Untitled task"}</span><span>{task.priority} · {task.estimateHours ?? "—"} h</span></summary>
              <div className="import-item-fields">
                <label className="form-label">Title<Input value={task.title} onChange={(event) => updateTask(index, { title: event.target.value })} /></label>
                <label className="form-label">Description<Textarea rows={3} value={task.description} onChange={(event) => updateTask(index, { description: event.target.value })} /></label>
                <details className="import-source-reference">
                  <summary>Source in uploaded Markdown</summary>
                  {task.sourceMatches?.length
                    ? task.sourceMatches.map((source, sourceIndex) => <div key={`${source.line}-${sourceIndex}`}>
                      <strong>{source.label} · line {source.line}</strong>
                      <pre>{source.excerpt}</pre>
                    </div>)
                    : <p>No matching source line was found. Verify the task against the uploaded Markdown.</p>}
                </details>
                <div className="form-grid">
                  <label className="form-label">Status<select className="field" value={task.status} onChange={(event) => updateTask(index, { status: event.target.value as ProjectImportTask["status"] })}><option value="todo">To do</option><option value="in-progress">In progress</option><option value="done">Done</option></select></label>
                  <label className="form-label">Priority<select className="field" value={task.priority} onChange={(event) => updateTask(index, { priority: event.target.value as ProjectImportTask["priority"] })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
                </div>
                <div className="form-grid">
                  <label className="form-label">Estimate (hours)<Input type="number" min="0" step="0.5" value={task.estimateHours ?? ""} onChange={(event) => updateTask(index, { estimateHours: event.target.value === "" ? null : Number(event.target.value) })} /></label>
                  <label className="form-label">Start date<Input type="date" value={task.startDate ?? ""} onChange={(event) => updateTask(index, { startDate: event.target.value || null })} /></label>
                </div>
                <label className="form-label">Due date<Input type="date" value={task.dueDate ?? ""} onChange={(event) => updateTask(index, { dueDate: event.target.value || null })} /></label>
                <label className="form-label">Tags <span className="label-hint">comma separated</span><Input value={task.tags.join(", ")} onChange={(event) => updateTask(index, { tags: splitCommaList(event.target.value) })} /></label>
                <label className="form-label">Checklist <span className="label-hint">one item per line</span><Textarea rows={4} value={task.checklist.join("\n")} onChange={(event) => updateTask(index, { checklist: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })} /></label>
                <label className="form-label">Depends on <span className="label-hint">task titles, comma separated</span><Input value={task.dependsOnTitles.join(", ")} onChange={(event) => updateTask(index, { dependsOnTitles: splitCommaList(event.target.value) })} /></label>
                <label className="form-label">Links <span className="label-hint">one URL per line</span><Textarea rows={2} value={task.links.join("\n")} onChange={(event) => updateTask(index, { links: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })} /></label>
                <Button type="button" variant="ghost" size="sm" onClick={() => setDraft({ ...draft, tasks: draft.tasks.filter((_, taskIndex) => taskIndex !== index) })}><Trash2 size={14} />Remove task</Button>
              </div>
            </details>)}
          </div>
        </section>

        <section className="import-section">
          <div className="import-section-heading"><h3>Snippets</h3><Button type="button" variant="secondary" size="sm" onClick={addSnippet}><Plus size={14} />Add snippet</Button></div>
          <div className="import-item-list">
            {draft.snippets.map((snippet, index) => <details className="import-item" key={`${snippet.title}-${index}`}>
              <summary><span>{snippet.title || "Untitled snippet"}</span><span>{snippet.language}</span></summary>
              <div className="import-item-fields">
                <label className="form-label">Title<Input value={snippet.title} onChange={(event) => updateSnippet(index, { title: event.target.value })} /></label>
                <label className="form-label">Language<Input value={snippet.language} onChange={(event) => updateSnippet(index, { language: event.target.value })} /></label>
                <label className="form-label">Code<Textarea className="code-editor import-code-editor" rows={8} spellCheck={false} value={snippet.code} onChange={(event) => updateSnippet(index, { code: event.target.value })} /></label>
                <label className="form-label">Explanation<Textarea rows={3} value={snippet.explanation} onChange={(event) => updateSnippet(index, { explanation: event.target.value })} /></label>
                <label className="form-label">Tags<Input value={snippet.tags.join(", ")} onChange={(event) => updateSnippet(index, { tags: splitCommaList(event.target.value) })} /></label>
                <label className="form-label">Source URL<Input value={snippet.sourceUrl ?? ""} onChange={(event) => updateSnippet(index, { sourceUrl: event.target.value || null })} /></label>
                {snippet.additionalCodeBlocks.map((block, blockIndex) => <fieldset className="import-code-block" key={`${block.label}-${blockIndex}`}>
                  <legend>Additional code block {blockIndex + 1}</legend>
                  <label className="form-label">Label<Input value={block.label} onChange={(event) => updateSnippet(index, { additionalCodeBlocks: updateAt(snippet.additionalCodeBlocks, blockIndex, (item) => ({ ...item, label: event.target.value })) })} /></label>
                  <label className="form-label">Language<Input value={block.language} onChange={(event) => updateSnippet(index, { additionalCodeBlocks: updateAt(snippet.additionalCodeBlocks, blockIndex, (item) => ({ ...item, language: event.target.value })) })} /></label>
                  <label className="form-label">Code<Textarea className="code-editor import-code-editor" rows={5} spellCheck={false} value={block.code} onChange={(event) => updateSnippet(index, { additionalCodeBlocks: updateAt(snippet.additionalCodeBlocks, blockIndex, (item) => ({ ...item, code: event.target.value })) })} /></label>
                  <Button type="button" variant="ghost" size="sm" onClick={() => updateSnippet(index, { additionalCodeBlocks: snippet.additionalCodeBlocks.filter((_, itemIndex) => itemIndex !== blockIndex) })}><Trash2 size={14} />Remove code block</Button>
                </fieldset>)}
                <Button type="button" variant="secondary" size="sm" onClick={() => updateSnippet(index, { additionalCodeBlocks: [...snippet.additionalCodeBlocks, { label: "", language: "text", code: "" }] })}><Plus size={14} />Add code block</Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setDraft({ ...draft, snippets: draft.snippets.filter((_, snippetIndex) => snippetIndex !== index) })}><Trash2 size={14} />Remove snippet</Button>
              </div>
            </details>)}
            {!draft.snippets.length && <p className="import-hint">No snippets detected.</p>}
          </div>
        </section>

        <section className="import-section">
          <div className="import-section-heading"><h3>Resources</h3><Button type="button" variant="secondary" size="sm" onClick={addResource}><Plus size={14} />Add resource</Button></div>
          <div className="import-item-list">
            {draft.resources.map((resource, index) => <details className="import-item" key={`${resource.name}-${index}`}>
              <summary><span>{resource.name || "Untitled resource"}</span><span>{resource.kind}</span></summary>
              <div className="import-item-fields">
                <label className="form-label">Kind<select className="field" value={resource.kind} onChange={(event) => updateResource(index, { kind: event.target.value as ProjectImportResource["kind"] })}><option value="reference">Reference</option><option value="library">Library</option></select></label>
                <label className="form-label">Name<Input value={resource.name} onChange={(event) => updateResource(index, { name: event.target.value })} /></label>
                <label className="form-label">Version<Input value={resource.version} onChange={(event) => updateResource(index, { version: event.target.value })} /></label>
                <label className="form-label">URL<Input value={resource.url} onChange={(event) => updateResource(index, { url: event.target.value })} /></label>
                <label className="form-label">Notes<Textarea rows={2} value={resource.notes} onChange={(event) => updateResource(index, { notes: event.target.value })} /></label>
                <label className="form-label">Tags<Input value={resource.tags.join(", ")} onChange={(event) => updateResource(index, { tags: splitCommaList(event.target.value) })} /></label>
                <Button type="button" variant="ghost" size="sm" onClick={() => setDraft({ ...draft, resources: draft.resources.filter((_, resourceIndex) => resourceIndex !== index) })}><Trash2 size={14} />Remove resource</Button>
              </div>
            </details>)}
            {!draft.resources.length && <p className="import-hint">No resources detected.</p>}
          </div>
        </section>

        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions import-actions">
          <Button type="button" variant="secondary" onClick={chooseAnotherFile}>Choose another file</Button>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel import</Button>
          <Button type="button" onClick={confirmImport}>
            {duplicateProjectName ? "Import duplicate anyway" : "Import project and content"}
          </Button>
        </div>
      </div>}
    </Modal>
  );
}
