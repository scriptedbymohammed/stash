"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { Check, Code2, Download, ExternalLink, FileText, Pencil, Plus, Search, Share2, Star, Trash2 } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark, oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Project, Snippet } from "@/types";
import { useAppData } from "@/hooks/use-app-data";
import { useTheme } from "@/hooks/use-theme";
import { Badge, Button, ConfirmDialog, EmptyState, Input, Modal } from "@/components/ui";
import { SnippetForm } from "@/components/forms";

const syntaxLanguages = new Set(["typescript", "javascript", "tsx", "jsx", "python", "css", "html", "json", "bash", "sql"]);

export function SnippetManager({ projectId }: { projectId: string }) {
  const { snippets, projects, dispatch } = useAppData();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Snippet | null>(null);
  const [deleting, setDeleting] = useState<Snippet | null>(null);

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
  function deleteSnippet() {
    if (!deleting) return;
    dispatch({ type: "snippet/delete", id: deleting.id });
    setDeleting(null);
  }
  function toggleFavorite(snippet: Snippet) {
    dispatch({ type: "snippet/update", snippet: { ...snippet, isFavorite: !snippet.isFavorite, updatedAt: new Date().toISOString() } });
  }

  const projectSnippets = snippets.filter((snippet) => snippet.projectId === projectId);
  return (
    <div>
      <div className="section-toolbar"><div><h2 className="section-title">Saved snippets</h2><p className="section-subtitle">Keep useful discoveries close to your project.</p></div><Button onClick={() => setCreating(true)}><Plus size={16} />Add snippet</Button></div>
      {projectSnippets.length ? <div className="snippet-grid">{projectSnippets.map((snippet) => <SnippetCard key={snippet.id} snippet={snippet} projects={projects} onEdit={() => setEditing(snippet)} onDelete={() => setDeleting(snippet)} onToggleFavorite={() => toggleFavorite(snippet)} />)}</div> : <EmptyState icon={<Code2 size={22} />} title="Nothing saved here yet" description="Capture a useful code pattern or something you learned." action={<Button variant="secondary" onClick={() => setCreating(true)}><Plus size={16} />Save a snippet</Button>} />}
      {creating && <Modal title="Save a snippet" description="Keep the code and the context together." onClose={() => setCreating(false)} wide><SnippetForm projectId={projectId} projects={projects} onSubmit={createSnippet} onCancel={() => setCreating(false)} /></Modal>}
      {editing && <Modal title="Edit snippet" onClose={() => setEditing(null)} wide><SnippetForm initial={editing} projectId={projectId} projects={projects} onSubmit={updateSnippet} onCancel={() => setEditing(null)} /></Modal>}
      {deleting && <ConfirmDialog title="Delete snippet?" description={`"${deleting.title}" and its code blocks will be permanently deleted.`} onClose={() => setDeleting(null)} onConfirm={deleteSnippet} />}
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
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Snippet | null>(null);
  const [deleting, setDeleting] = useState<Snippet | null>(null);

  const languages = Array.from(new Set(snippets.flatMap((snippet) => [
    snippet.language,
    ...snippet.additionalCodeBlocks.map((block) => block.language)
  ]))).sort();
  const tags = Array.from(new Set(snippets.flatMap((snippet) => snippet.tags))).sort();
  const filtered = useMemo(() => snippets.filter((snippet) => {
    const project = projects.find((item) => item.id === snippet.projectId);
    const query = search.toLowerCase();
    const searchable = [
      snippet.title,
      snippet.code,
      snippet.explanation,
      snippet.language,
      ...snippet.additionalCodeBlocks.flatMap((block) => [block.label, block.code, block.language]),
      ...snippet.tags
    ].join(" ").toLowerCase();
    return searchable.includes(query) &&
      (projectFilter === "all" || snippet.projectId === projectFilter) &&
      (languageFilter === "all" || snippet.language === languageFilter ||
        snippet.additionalCodeBlocks.some((block) => block.language === languageFilter)) &&
      (tagFilter === "all" || snippet.tags.includes(tagFilter)) &&
      (!favoritesOnly || snippet.isFavorite) &&
      (snippet.projectId === null || project !== undefined);
  }), [snippets, projects, search, projectFilter, languageFilter, tagFilter, favoritesOnly]);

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
  function deleteSnippet() {
    if (!deleting) return;
    dispatch({ type: "snippet/delete", id: deleting.id });
    setDeleting(null);
  }
  function toggleFavorite(snippet: Snippet) {
    dispatch({ type: "snippet/update", snippet: { ...snippet, isFavorite: !snippet.isFavorite, updatedAt: new Date().toISOString() } });
  }

  return (
    <>
      <div className="notes-toolbar">
        <label className="search-field notes-search"><Search size={17} /><Input aria-label="Search snippets" aria-keyshortcuts="/" title="Press / to focus search" placeholder="Search titles, code, notes, tags..." value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <Button onClick={() => setCreating(true)}><Plus size={16} />Add snippet</Button>
      </div>
      <div className="filter-bar notes-filters">
        <select className="filter-select" aria-label="Filter by project" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}><option value="all">All projects</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}<option value="">Standalone notes</option></select>
        <select className="filter-select" aria-label="Filter by language" value={languageFilter} onChange={(e) => setLanguageFilter(e.target.value)}><option value="all">All languages</option>{languages.map((language) => <option key={language} value={language}>{language}</option>)}</select>
        <select className="filter-select" aria-label="Filter by tag" value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}><option value="all">All tags</option>{tags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}</select>
        <label className="favorites-filter"><input type="checkbox" checked={favoritesOnly} onChange={(event) => setFavoritesOnly(event.target.checked)} />Favorites only</label>
        <span className="result-count" aria-hidden="true">{filtered.length} {filtered.length === 1 ? "snippet" : "snippets"}</span>
      </div>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        Showing {filtered.length} {filtered.length === 1 ? "snippet" : "snippets"}
        {search ? ` matching ${search}` : ""}
        {projectFilter !== "all" ? `, project filter ${projects.find((item) => item.id === projectFilter)?.name ?? "standalone notes"}` : ""}
        {languageFilter !== "all" ? `, language ${languageFilter}` : ""}
        {tagFilter !== "all" ? `, tag ${tagFilter}` : ""}
        {favoritesOnly ? ", favorites only" : ""}.
      </p>
      {filtered.length ? <div className="snippet-grid notes-grid">{filtered.map((snippet) => <SnippetCard key={snippet.id} snippet={snippet} projects={projects} onEdit={() => setEditing(snippet)} onDelete={() => setDeleting(snippet)} onToggleFavorite={() => toggleFavorite(snippet)} theme={theme === "dark" ? "dark" : "light"} />)}</div> : <EmptyState icon={<FileText size={22} />} title={snippets.length ? "No snippets found" : "Your learning library starts here"} description={snippets.length ? "Try another search or filter." : "Save code and explanations you want to understand later."} action={!snippets.length ? <Button variant="secondary" onClick={() => setCreating(true)}><Plus size={16} />Add your first snippet</Button> : undefined} />}
      {creating && <Modal title="Save a snippet" description="Add a project note or a standalone discovery." onClose={() => setCreating(false)} wide><SnippetForm projectId={null} projects={projects} allowProjectSelect onSubmit={saveSnippet} onCancel={() => setCreating(false)} /></Modal>}
      {editing && <Modal title="Edit snippet" onClose={() => setEditing(null)} wide><SnippetForm initial={editing} projectId={editing.projectId} projects={projects} allowProjectSelect onSubmit={updateSnippet} onCancel={() => setEditing(null)} /></Modal>}
      {deleting && <ConfirmDialog title="Delete snippet?" description={`"${deleting.title}" and its code blocks will be permanently deleted.`} onClose={() => setDeleting(null)} onConfirm={deleteSnippet} />}
    </>
  );
}

function SnippetCard({
  snippet,
  projects,
  onEdit,
  onDelete,
  onToggleFavorite,
  theme = "light"
}: {
  snippet: Snippet;
  projects: Project[];
  onEdit: () => void;
  onDelete: () => void;
  onToggleFavorite: () => void;
  theme?: "light" | "dark";
}) {
  const [copiedBlock, setCopiedBlock] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const project = projects.find((item) => item.id === snippet.projectId);
  const codeBlocks = [
    { id: "main", label: "", language: snippet.language, code: snippet.code },
    ...snippet.additionalCodeBlocks
  ];

  function getShareText(): string {
    const blocks = codeBlocks.map((block, index) => {
      const label = block.label || `Code block ${index + 1}`;
      return `### ${label} (${block.language})\n\n\`\`\`${block.language}\n${block.code}\n\`\`\``;
    }).join("\n\n");
    const notes = snippet.explanation ? `${snippet.explanation}\n\n` : "";
    const source = snippet.sourceUrl ? `Source: ${snippet.sourceUrl}\n\n` : "";
    return `# ${snippet.title}\n\n${notes}${blocks}\n\n${source}`.trim();
  }

  async function copyCode(code: string, blockId: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedBlock(blockId);
      setMessage("Code copied to clipboard.");
      window.setTimeout(() => setCopiedBlock(null), 1800);
    } catch {
      setMessage("Could not copy code. Check clipboard permissions.");
    }
  }

  function downloadSnippet() {
    try {
      const fileName = snippet.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "snippet";
      const url = URL.createObjectURL(new Blob([getShareText()], { type: "text/markdown;charset=utf-8" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${fileName}.md`;
      document.body.appendChild(anchor);
      anchor.click();
      window.setTimeout(() => {
        anchor.remove();
        URL.revokeObjectURL(url);
      }, 1000);
      setMessage("Markdown download started.");
    } catch {
      setMessage("Could not create the snippet download.");
    }
  }

  async function shareSnippet() {
    const text = getShareText();
    if (navigator.share) {
      try {
        await navigator.share({ title: snippet.title, text, ...(snippet.sourceUrl ? { url: snippet.sourceUrl } : {}) });
        setMessage("Snippet shared.");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setMessage("Could not share the snippet.");
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Share text copied to clipboard.");
    } catch {
      setMessage("Sharing is unavailable and clipboard access was denied.");
    }
  }

  return (
    <article className="snippet-card">
      <div className="snippet-card-header">
        <div className="snippet-title-wrap"><span className="snippet-language-icon"><Code2 size={16} /></span><div><h3>{snippet.title}</h3><span className="snippet-language">{snippet.language}</span></div></div>
        <div className="snippet-card-actions">
          <button type="button" className={`snippet-favorite ${snippet.isFavorite ? "is-favorite" : ""}`} aria-label={snippet.isFavorite ? `Remove ${snippet.title} from favorites` : `Add ${snippet.title} to favorites`} aria-pressed={snippet.isFavorite} title={snippet.isFavorite ? "Remove from favorites" : "Add to favorites"} onClick={onToggleFavorite}><Star size={16} /></button>
          <button type="button" aria-label={`Download ${snippet.title} as Markdown`} title="Download Markdown" onClick={downloadSnippet}><Download size={15} /></button>
          <button type="button" aria-label={`Share ${snippet.title}`} title="Share snippet" onClick={shareSnippet}><Share2 size={15} /></button>
          <button type="button" aria-label={`Edit snippet: ${snippet.title}`} title="Edit snippet" onClick={onEdit}><Pencil size={15} /></button>
          <button type="button" aria-label={`Delete snippet: ${snippet.title}`} title="Delete snippet" onClick={onDelete}><Trash2 size={15} /></button>
        </div>
      </div>
      {project ? <Link href={`/projects/${project.id}`} className="snippet-project-link"><span className="project-dot" style={{ backgroundColor: project.color }} />{project.name}<ExternalLink size={12} /></Link> : <span className="standalone-note">Standalone note</span>}
      <div className="snippet-code-blocks">{codeBlocks.map((block, index) => {
        const language = syntaxLanguages.has(block.language) ? block.language : "text";
        const label = block.label || (index === 0 ? language : `Code block ${index + 1}`);
        return <div className="code-frame" key={block.id}>
          <div className="code-toolbar"><span>{label}{block.label ? ` · ${language}` : ""}</span><button type="button" aria-label={`Copy ${label} code for ${snippet.title}`} onClick={() => copyCode(block.code, block.id)}>{copiedBlock === block.id ? <Check size={13} /> : <Code2 size={13} />}{copiedBlock === block.id ? "Copied" : "Copy"}</button></div>
          {language === "text"
            ? <pre className="plain-code"><code>{block.code}</code></pre>
            : <SyntaxHighlighter language={language} style={theme === "dark" ? oneDark : oneLight} customStyle={{ margin: 0, padding: "14px 16px", background: "transparent", fontSize: "12px", lineHeight: "1.65", maxHeight: "250px" }} wrapLongLines>{block.code}</SyntaxHighlighter>}
        </div>;
      })}</div>
      {message && <p className="snippet-card-message" role="status" aria-live="polite">{message}</p>}
      {snippet.explanation && <div className="snippet-explanation markdown-content"><ReactMarkdown>{snippet.explanation}</ReactMarkdown></div>}
      {snippet.sourceUrl && <a className="snippet-source" href={snippet.sourceUrl} target="_blank" rel="noreferrer">Source <ExternalLink size={12} /></a>}
      {snippet.tags.length > 0 && <div className="tag-row">{snippet.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}</div>}
    </article>
  );
}
