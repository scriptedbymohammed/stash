"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, CheckSquare, LayoutDashboard, Moon, Plus, Sun, Orbit } from "lucide-react";
import { useAppData } from "@/hooks/use-app-data";
import { useTheme } from "@/hooks/use-theme";
import { Button, Modal } from "@/components/ui";
import { ProjectForm } from "@/components/forms";
import { Project } from "@/types";

function makeId(): string {
  return crypto.randomUUID();
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { projects, dispatch } = useAppData();
  const { theme, toggleTheme } = useTheme();
  const [showNewProject, setShowNewProject] = useState(false);

  function createProject(values: Pick<Project, "name" | "description" | "color">) {
    const now = new Date().toISOString();
    dispatch({ type: "project/add", project: { ...values, id: makeId(), createdAt: now, updatedAt: now } });
    setShowNewProject(false);
  }

  const nav = (
    <>
      <Link className={`nav-link ${pathname === "/" ? "active" : ""}`} href="/"><LayoutDashboard size={18} /><span>Dashboard</span></Link>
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
    </>
  );

  return (
    <>
      <div className="app-shell">
        <aside className="sidebar">
          <Link href="/" className="brand"><span className="brand-icon"><Orbit size={19} /></span><span>Orbit<span className="brand-dot">.</span></span></Link>
          <nav className="side-nav">{nav}</nav>
          <div className="sidebar-footer">
            <button type="button" className="theme-toggle" onClick={toggleTheme}>{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}<span>{theme === "dark" ? "Light mode" : "Dark mode"}</span></button>
            <p>Made for your next big idea.</p>
          </div>
        </aside>
        <div className="main-column">
          <header className="mobile-header">
            <Link href="/" className="brand"><span className="brand-icon"><Orbit size={18} /></span><span>Orbit<span className="brand-dot">.</span></span></Link>
            <button type="button" className="mobile-theme" onClick={toggleTheme} aria-label="Toggle color theme">{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
          </header>
          <main className="main-content">
            {children}
          </main>
          <nav className="mobile-bottom-nav">
            <Link className={pathname === "/" ? "active" : ""} href="/"><LayoutDashboard size={19} /><span>Home</span></Link>
            <Link className={pathname.startsWith("/projects") || pathname === "/" ? "active" : ""} href="/"><CheckSquare size={19} /><span>Projects</span></Link>
            <Link className={pathname === "/notes" ? "active" : ""} href="/notes"><BookOpen size={19} /><span>Notes</span></Link>
          </nav>
        </div>
      </div>
      {showNewProject && <Modal title="Create a project" description="Give your project a home in Orbit." onClose={() => setShowNewProject(false)}><ProjectForm onSubmit={createProject} onCancel={() => setShowNewProject(false)} /></Modal>}
    </>
  );
}

export function NewProjectButton({ onClick }: { onClick: () => void }) {
  return <Button onClick={onClick}><Plus size={17} />New project</Button>;
}
