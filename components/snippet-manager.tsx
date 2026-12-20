"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Code2, ExternalLink, FileText, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark, oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Project, Snippet } from "@/types";
import { useAppData } from "@/hooks/use-app-data";
import { useTheme } from "@/hooks/use-theme";
import { Badge, Button, EmptyState, Input, Modal } from "@/components/ui";
import { SnippetForm } from "@/components/forms";

export function SnippetManager({ projectId }: { projectId: string }) {
  const { snippets, projects, dispatch } = useAppData();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Snippet | null>(null);

  function createSnippet(values: Omit<Snippet, "id" | "createdAt" | "updatedAt">) {
    const now = new Date().toISOString();
    dispatch({ type: "snippet/add", snippet: { ...values, id: crypto.randomUUID(), createdAt: now, updatedAt: now } });
    setCreating(false);
  }
  function updateSnippet(values: Omit<Snippet, "id" | "createdAt" | "updatedAt">) {
    if (!editing) return;
    dispatch({ type: "snippet/update", snippet: { ...editing, ...values, updatedAt: new Date().toISOString() } });
    setEditing(null);
  }
  function deleteSnippet(snippet: Snippet) {
    if (window.confirm(`Delete "${snippet.title}"? This cannot be undone.`)) dispatch({ type: "snippet/delete", id: snippet.id });
  }

  const projectSnippets = snippets.filter((snippet) => snippet.projectId === projectId);
  return (
    <div>
      <div className="section-toolbar"><div><h2 className="section-title">Saved snippets</h2><p className="section-subtitle">Keep useful discoveries close to your project.</p></div><Button onClick={() => setCreating(true)}><Plus size={16} />Add snippet</Button></div>
      {projectSnippets.length ? <div className="snippet-grid">{projectSnippets.map((snippet) => <SnippetCard key={snippet.id} snippet={snippet} projects={projects} onEdit={() => setEditing(snippet)} onDelete={() => deleteSnippet(snippet)} />)}</div> : <EmptyState icon={<Code2 size={22} />} title="Nothing saved here yet" description="Capture a useful code pattern or something you learned." action={<Button variant="secondary" onClick={() => setCreating(true)}><Plus size={16} />Save a snippet</Button>} />}
      {creating && <Modal title="Save a snippet" description="Keep the code and the context together." onClose={() => setCreating(false)} wide><SnippetForm projectId={projectId} projects={projects} onSubmit={createSnippet} onCancel={() => setCreating(false)} /></Modal>}
      {editing && <Modal title="Edit snippet" onClose={() => setEditing(null)} wide><SnippetForm initial={editing} projectId={projectId} projects={projects} onSubmit={updateSnippet} onCancel={() => setEditing(null)} /></Modal>}
    </div>
  );
}

export function NotesLibrary() {
  const { snippets, projects, dispatch } = useAppData();
  const { theme } = useTheme();
  const [search, setSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Snippet | null>(null);

  const languages = Array.from(new Set(snippets.map((snippet) => snippet.language))).sort();
  const tags = Array.from(new Set(snippets.flatMap((snippet) => snippet.tags))).sort();
  const filtered = useMemo(() => snippets.filter((snippet) => {
    const project = projects.find((item) => item.id === snippet.projectId);
    const query = search.toLowerCase();
    const searchable = [snippet.title, snippet.code, snippet.explanation, snippet.language, ...snippet.tags].join(" ").toLowerCase();
    return searchable.includes(query) &&
      (projectFilter === "all" || snippet.projectId === projectFilter) &&
      (languageFilter === "all" || snippet.language === languageFilter) &&
      (tagFilter === "all" || snippet.tags.includes(tagFilter)) &&
      (snippet.projectId === null || project !== undefined);
  }), [snippets, projects, search, projectFilter, languageFilter, tagFilter]);

  function saveSnippet(values: Omit<Snippet, "id" | "createdAt" | "updatedAt">) {
    const now = new Date().toISOString();
    dispatch({ type: "snippet/add", snippet: { ...values, id: crypto.randomUUID(), createdAt: now, updatedAt: now } });
    setCreating(false);
  }
  function updateSnippet(values: Omit<Snippet, "id" | "createdAt" | "updatedAt">) {
    if (!editing) return;
    dispatch({ type: "snippet/update", snippet: { ...editing, ...values, updatedAt: new Date().toISOString() } });
    setEditing(null);
  }
  function deleteSnippet(snippet: Snippet) {
    if (window.confirm(`Delete "${snippet.title}"? This cannot be undone.`)) dispatch({ type: "snippet/delete", id: snippet.id });
  }

  return (
    <>
      <div className="notes-toolbar">
        <label className="search-field notes-search"><Search size={17} /><Input aria-label="Search snippets" placeholder="Search titles, code, notes, tags..." value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <Button onClick={() => setCreating(true)}><Plus size={16} />Add snippet</Button>
      </div>
      <div className="filter-bar notes-filters">
        <select className="filter-select" aria-label="Filter by project" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}><option value="all">All projects</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}<option value="">Standalone notes</option></select>
        <select className="filter-select" aria-label="Filter by language" value={languageFilter} onChange={(e) => setLanguageFilter(e.target.value)}><option value="all">All languages</option>{languages.map((language) => <option key={language} value={language}>{language}</option>)}</select>
        <select className="filter-select" aria-label="Filter by tag" value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}><option value="all">All tags</option>{tags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}</select>
        <span className="result-count">{filtered.length} {filtered.length === 1 ? "snippet" : "snippets"}</span>
      </div>
      {filtered.length ? <div className="snippet-grid notes-grid">{filtered.map((snippet) => <SnippetCard key={snippet.id} snippet={snippet} projects={projects} onEdit={() => setEditing(snippet)} onDelete={() => deleteSnippet(snippet)} theme={theme === "dark" ? "dark" : "light"} />)}</div> : <EmptyState icon={<FileText size={22} />} title={snippets.length ? "No snippets found" : "Your learning library starts here"} description={snippets.length ? "Try another search or filter." : "Save code and explanations you want to understand later."} action={!snippets.length ? <Button variant="secondary" onClick={() => setCreating(true)}><Plus size={16} />Add your first snippet</Button> : undefined} />}
      {creating && <Modal title="Save a snippet" description="Add a project note or a standalone discovery." onClose={() => setCreating(false)} wide><SnippetForm projectId={null} projects={projects} allowProjectSelect onSubmit={saveSnippet} onCancel={() => setCreating(false)} /></Modal>}
      {editing && <Modal title="Edit snippet" onClose={() => setEditing(null)} wide><SnippetForm initial={editing} projectId={editing.projectId} projects={projects} allowProjectSelect onSubmit={updateSnippet} onCancel={() => setEditing(null)} /></Modal>}
    </>
  );
}

function SnippetCard({
  snippet,
  projects,
  onEdit,
  onDelete,
  theme = "light"
}: {
  snippet: Snippet;
  projects: Project[];
  onEdit: () => void;
  onDelete: () => void;
  theme?: "light" | "dark";
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const project = projects.find((item) => item.id === snippet.projectId);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(snippet.code);
      setCopied(true);
      setCopyError("");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopyError("Could not copy. Check clipboard permissions.");
    }
  }

  return (
    <article className="snippet-card">
      <div className="snippet-card-header">
        <div className="snippet-title-wrap"><span className="snippet-language-icon"><Code2 size={16} /></span><div><h3>{snippet.title}</h3><span className="snippet-language">{snippet.language}</span></div></div>
        <div className="task-actions"><button type="button" title="Edit snippet" aria-label={`Edit ${snippet.title}`} onClick={onEdit}><Pencil size={15} /></button><button type="button" title="Delete snippet" aria-label={`Delete ${snippet.title}`} onClick={onDelete}><Trash2 size={15} /></button></div>
      </div>
      {project ? <Link href={`/projects/${project.id}`} className="snippet-project-link"><span className="project-dot" style={{ backgroundColor: project.color }} />{project.name}<ExternalLink size={12} /></Link> : <span className="standalone-note">Standalone note</span>}
      <div className="code-frame">
        <div className="code-toolbar"><span>{snippet.language}</span><button type="button" onClick={copyCode}>{copied ? <Check size={13} /> : <Code2 size={13} />}{copied ? "Copied" : "Copy"}</button></div>
        <SyntaxHighlighter language={snippet.language} style={theme === "dark" ? oneDark : oneLight} customStyle={{ margin: 0, padding: "14px 16px", background: "transparent", fontSize: "12px", lineHeight: "1.65", maxHeight: "250px" }} wrapLongLines>
          {snippet.code}
        </SyntaxHighlighter>
      </div>
      {copyError && <p className="copy-error">{copyError}</p>}
      {snippet.explanation && <p className="snippet-explanation">{snippet.explanation}</p>}
      {snippet.sourceUrl && <a className="snippet-source" href={snippet.sourceUrl} target="_blank" rel="noreferrer">Source <ExternalLink size={12} /></a>}
      {snippet.tags.length > 0 && <div className="tag-row">{snippet.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}</div>}
    </article>
  );
}
