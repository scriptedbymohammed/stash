"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { BookOpen, CheckSquare, Database, LayoutDashboard, Library, Moon, Plus, Settings2, Sun } from "lucide-react";
import { useAppData } from "@/hooks/use-app-data";
import { useTheme } from "@/hooks/use-theme";
import { Button, Modal } from "@/components/ui";
import { ProjectForm, SnippetForm, TaskForm } from "@/components/forms";
import { ProjectFormValues, Snippet, Task } from "@/types";
import { getStorageRecoveryNotice, subscribeToAppData } from "@/lib/storage";

type QuickCreateKind = "choose" | "task" | "project" | "snippet" | null;

function getServerRecoveryNotice(): null {
  return null;
}

function makeId(): string {
  return crypto.randomUUID();
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { projects, tasks, dispatch, lastImport } = useAppData();
  const { theme, toggleTheme } = useTheme();
  const [showNewProject, setShowNewProject] = useState(false);
  const [quickCreate, setQuickCreate] = useState<QuickCreateKind>(null);
  const [projectsAnchor, setProjectsAnchor] = useState(false);
  const [undoError, setUndoError] = useState("");
  const recoveryNotice = useSyncExternalStore(subscribeToAppData, getStorageRecoveryNotice, getServerRecoveryNotice);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.querySelector('[role="dialog"]')) return;
      const target = event.target;
      if (target instanceof HTMLElement &&
          (target.isContentEditable || target.closest("input, textarea, select, [contenteditable='true']"))) return;

      if (event.key.toLowerCase() === "n") {
        if (event.shiftKey) return;
        event.preventDefault();
        setQuickCreate("choose");
      } else if (event.key === "/") {
        const search = document.querySelector<HTMLInputElement>('[aria-label="Search tasks"], [aria-label="Search snippets"], [aria-label="Search resources"]');
        if (search) {
          event.preventDefault();
          search.focus();
        }
      }
    };
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    const updateAnchor = () => setProjectsAnchor(window.location.hash === "#projects");
    updateAnchor();
    window.addEventListener("hashchange", updateAnchor);
    return () => window.removeEventListener("hashchange", updateAnchor);
  }, [pathname]);

  function createProject(values: ProjectFormValues) {
    const now = new Date().toISOString();
    dispatch({ type: "project/add", project: { ...values, id: makeId(), createdAt: now, updatedAt: now } });
    setShowNewProject(false);
    setQuickCreate(null);
  }

  function createTask(values: Omit<Task, "id" | "createdAt" | "updatedAt">) {
    if (values.status === "done") {
      const blockers = values.dependsOn
        .map((id) => tasks.find((task) => task.id === id))
        .filter((task): task is Task => task !== undefined && task.status !== "done");
      if (blockers.length) {
        window.alert(`Complete ${blockers.map((task) => `"${task.title}"`).join(", ")} first.`);
        return;
      }
    }
    const now = new Date().toISOString();
    dispatch({ type: "task/add", task: { ...values, id: makeId(), createdAt: now, updatedAt: now } });
    setQuickCreate(null);
  }

  function createSnippet(values: Omit<Snippet, "id" | "createdAt" | "updatedAt">) {
    const now = new Date().toISOString();
    dispatch({ type: "snippet/add", snippet: { ...values, id: makeId(), createdAt: now, updatedAt: now } });
    setQuickCreate(null);
  }

  function undoLastImport() {
    if (!lastImport) return;
    try {
      dispatch({ type: "import/undo", receipt: lastImport });
      setUndoError("");
      if (pathname === `/projects/${lastImport.projectId}`) router.push("/");
    } catch (error) {
      setUndoError(error instanceof Error ? error.message : "The imported project could not be undone.");
    }
  }

  const nav = (
    <>
      <Link className={`nav-link ${pathname === "/" && !projectsAnchor ? "active" : ""}`} href="/"><LayoutDashboard size={18} /><span>Dashboard</span></Link>
      <div className="sidebar-section">
        <div className="sidebar-label">Your projects</div>
        {projects.map((project) => (
          <Link key={project.id} className={`nav-link project-nav ${pathname === `/projects/${project.id}` ? "active" : ""}`} href={`/projects/${project.id}`}>
            <span className="project-dot" style={{ backgroundColor: project.color }} /><span className="nav-project-name">{project.name}</span>
          </Link>
        ))}
        <button type="button" className="nav-link nav-add" onClick={() => setShowNewProject(true)}><Plus size={17} /><span>New project</span></button>
      </div>
      <Link className={`nav-link ${pathname === "/notes" ? "active" : ""}`} href="/notes"><BookOpen size={18} /><span>Notes & snippets</span></Link>
      <Link className={`nav-link ${pathname === "/resources" ? "active" : ""}`} href="/resources"><Library size={18} /><span>Libraries & references</span></Link>
      <Link className={`nav-link ${pathname === "/settings" ? "active" : ""}`} href="/settings"><Settings2 size={18} /><span>Data & backups</span></Link>
    </>
  );

  const quickProject = projects.find((project) => pathname === `/projects/${project.id}`) ?? projects[0];

  return (
    <>
      <div className="app-shell">
        <aside className="sidebar">
          <Link href="/" className="brand"><Image className="brand-icon" src="/imgs/stash-icon.png" width={31} height={31} alt="" priority /><span>Stash<span className="brand-dot">.</span></span></Link>
          <nav className="side-nav">{nav}</nav>
          <div className="sidebar-footer">
            <button type="button" className="theme-toggle" onClick={toggleTheme}>{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}<span>{theme === "dark" ? "Light mode" : "Dark mode"}</span></button>
            <p>Made for your next big idea.<span className="shortcut-hint">N quick create · / search</span></p>
          </div>
        </aside>
        <div className="main-column">
          <header className="mobile-header">
            <Link href="/" className="brand"><Image className="brand-icon" src="/imgs/stash-icon.png" width={27} height={27} alt="" priority /><span>Stash<span className="brand-dot">.</span></span></Link>
            <button type="button" className="mobile-theme" onClick={toggleTheme} aria-label="Toggle color theme">{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
          </header>
          <main className="main-content">
            {recoveryNotice && <div className="storage-warning" role="status">{recoveryNotice} <Link href="/settings">Open Data & backups</Link></div>}
            {lastImport && <div className="import-undo-banner" role="status">
              <div><strong>Imported “{lastImport.projectName}”</strong><span>You can still undo this import.</span>
                {undoError && <span className="import-undo-error" role="alert">{undoError}</span>}
              </div>
              <div className="import-undo-actions">
                <Link className="button button-secondary button-sm" href={`/projects/${lastImport.projectId}`}>Open project</Link>
                <Button variant="secondary" size="sm" onClick={undoLastImport}>Undo import</Button>
              </div>
            </div>}
            {children}
          </main>
          <nav className="mobile-bottom-nav" aria-label="Main navigation">
            <Link className={pathname === "/" && !projectsAnchor ? "active" : ""} href="/" onClick={() => setProjectsAnchor(false)}><LayoutDashboard size={19} /><span>Home</span></Link>
            <Link className={pathname.startsWith("/projects") || projectsAnchor ? "active" : ""} href="/#projects" onClick={() => setProjectsAnchor(true)}><CheckSquare size={19} /><span>Projects</span></Link>
            <Link className={pathname === "/notes" ? "active" : ""} href="/notes"><BookOpen size={19} /><span>Notes</span></Link>
            <Link className={pathname === "/resources" ? "active" : ""} href="/resources"><Library size={19} /><span>Resources</span></Link>
            <Link className={pathname === "/settings" ? "active" : ""} href="/settings"><Database size={19} /><span>Data</span></Link>
          </nav>
        </div>
      </div>
      {showNewProject && <Modal title="Create a project" description="Give your project a home in Stash." onClose={() => setShowNewProject(false)}><ProjectForm onSubmit={createProject} onCancel={() => setShowNewProject(false)} /></Modal>}
      {quickCreate && <Modal
        key={quickCreate}
        title={quickCreate === "choose" ? "Quick create" : quickCreate === "task" ? "Create a task" : quickCreate === "project" ? "Create a project" : "Save a snippet"}
        description={quickCreate === "choose" ? "Choose what you want to add." : undefined}
        onClose={() => setQuickCreate(null)}
        wide={quickCreate !== "project"}
      >
        {quickCreate === "choose" && <div className="quick-create-choices">
          <Button variant="secondary" onClick={() => setQuickCreate("task")}><CheckSquare size={16} />Task</Button>
          <Button variant="secondary" onClick={() => setQuickCreate("project")}><Plus size={16} />Project</Button>
          <Button variant="secondary" onClick={() => setQuickCreate("snippet")}><BookOpen size={16} />Snippet</Button>
        </div>}
        {quickCreate === "task" && (quickProject
          ? <TaskForm projectId={quickProject.id} projectTasks={tasks.filter((task) => task.projectId === quickProject.id)} onSubmit={createTask} onCancel={() => setQuickCreate(null)} />
          : <div className="quick-create-empty"><p>Create a project before adding tasks.</p><Button onClick={() => setQuickCreate("project")}><Plus size={16} />Create a project</Button></div>)}
        {quickCreate === "project" && <ProjectForm onSubmit={createProject} onCancel={() => setQuickCreate(null)} />}
        {quickCreate === "snippet" && <SnippetForm projectId={quickProject?.id ?? null} projects={projects} allowProjectSelect onSubmit={createSnippet} onCancel={() => setQuickCreate(null)} />}
      </Modal>}
    </>
  );
}

export function NewProjectButton({ onClick }: { onClick: () => void }) {
  return <Button onClick={onClick}><Plus size={17} />New project</Button>;
}
