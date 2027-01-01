"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CheckCircle2, CircleAlert, Clock3, FileUp, FolderKanban, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { useAppData } from "@/hooks/use-app-data";
import { ProjectFormValues } from "@/types";
import { ProjectImportDraft } from "@/types/project-import";
import { createImportedProjectData } from "@/lib/import-project-data";
import { ProjectCard } from "@/components/project-card";
import { ProjectForm } from "@/components/forms";
import { MarkdownProjectImport } from "@/components/markdown-project-import";
import { Button, EmptyState, Modal } from "@/components/ui";

export default function DashboardPage() {
  const { projects, tasks, dispatch } = useAppData();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);

  function createProject(values: ProjectFormValues) {
    const now = new Date().toISOString();
    dispatch({ type: "project/add", project: { ...values, id: crypto.randomUUID(), createdAt: now, updatedAt: now } });
    setCreating(false);
  }

  function importProject(draft: ProjectImportDraft) {
    const { data, receipt } = createImportedProjectData(draft);

    dispatch({
      type: "import/append",
      data,
      receipt
    });
    setImporting(false);
    router.push(`/projects/${receipt.projectId}`);
  }

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.status === "done").length;
  const completionRate = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const today = new Date();
  const todayDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const openTasks = tasks.filter((task) => task.status !== "done");
  const dueToday = openTasks.filter((task) => task.dueDate === todayDate).length;
  const overdue = openTasks.filter((task) => task.dueDate && task.dueDate < todayDate).length;
  const inProgress = tasks.filter((task) => task.status === "in-progress").length;
  const recentTasks = [...tasks]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);
  const recentProjects = [...projects]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3);

  return (
    <>
      <div className="page-heading dashboard-heading">
        <div><div className="eyebrow"><Sparkles size={14} /> YOUR WORKSPACE</div><h1>Good things take <span>focus.</span></h1><p>Keep your projects moving, one step at a time.</p></div>
        <div className="dashboard-heading-actions">
          <Button variant="secondary" onClick={() => setImporting(true)}><FileUp size={16} />Import Markdown</Button>
          <Button onClick={() => setCreating(true)}><Plus size={17} />New project</Button>
        </div>
      </div>
      <div className="overview-strip dashboard-overview">
        <div className="overview-stat"><span className="overview-icon"><FolderKanban size={18} /></span><div><strong>{projects.length}</strong><span>Projects</span></div></div>
        <div className="overview-stat overview-completion"><span className="overview-icon"><CheckCircle2 size={18} /></span><div><strong>{completionRate}%</strong><span>{completedTasks} of {totalTasks} tasks complete</span><div className="progress-track" role="progressbar" aria-label="Task completion" aria-valuenow={completionRate} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${completionRate}%` }} /></div></div></div>
        <div className="overview-stat"><span className="overview-icon"><CalendarDays size={18} /></span><div><strong>{dueToday}</strong><span>Due today</span></div></div>
        <div className="overview-stat"><span className="overview-icon overview-icon-warning"><CircleAlert size={18} /></span><div><strong>{overdue}</strong><span>Overdue</span></div></div>
        <div className="overview-stat"><span className="overview-icon"><Clock3 size={18} /></span><div><strong>{inProgress}</strong><span>In progress</span></div></div>
      </div>
      <div className="dashboard-recent">
        <section className="recent-panel">
          <div className="section-toolbar"><div><h2 className="section-title">Recent tasks</h2><p className="section-subtitle">Pick up where you left off.</p></div></div>
          {recentTasks.length ? <div className="recent-list">{recentTasks.map((task) => {
            const project = projects.find((item) => item.id === task.projectId);
            return <Link className="recent-task" href={`/projects/${task.projectId}`} key={task.id}>
              <span className={`recent-task-status status-${task.status}`} />
              <span className="recent-item-copy"><strong>{task.title}</strong><span>{project?.name ?? "Project"} · {task.status === "in-progress" ? "In progress" : task.status === "done" ? "Done" : "To do"}</span></span>
              <span className="recent-item-date">{new Date(task.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
            </Link>;
          })}</div> : <p className="recent-empty">Tasks you add will show up here.</p>}
        </section>
        <section className="recent-panel">
          <div className="section-toolbar"><div><h2 className="section-title">Recently updated</h2><p className="section-subtitle">Your latest project spaces.</p></div></div>
          {recentProjects.length ? <div className="recent-list">{recentProjects.map((project) => <Link className="recent-project" href={`/projects/${project.id}`} key={project.id}>
            <span className="project-dot" style={{ backgroundColor: project.color }} />
            <span className="recent-item-copy"><strong>{project.name}</strong><span>{project.description || "Project workspace"}</span></span>
            <span className="recent-item-date">{new Date(project.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
          </Link>)}</div> : <p className="recent-empty">Your projects will show up here.</p>}
        </section>
      </div>
      <div id="projects" className="section-toolbar project-section-toolbar"><div><h2 className="section-title">Your projects</h2><p className="section-subtitle">A little structure for your big ideas.</p></div>{projects.length > 0 && <Button variant="secondary" onClick={() => setCreating(true)}><Plus size={16} />Add project</Button>}</div>
      {projects.length ? <div className="project-grid">{projects.map((project) => <ProjectCard key={project.id} project={project} tasks={tasks.filter((task) => task.projectId === project.id)} />)}</div> : <EmptyState icon={<FolderKanban size={22} />} title="Start with a project" description="Create a home for the work you want to move forward." action={<Button onClick={() => setCreating(true)}><Plus size={16} />Create your first project</Button>} />}
      {creating && <Modal title="Create a project" description="Give your project a home in Stash." onClose={() => setCreating(false)}><ProjectForm onSubmit={createProject} onCancel={() => setCreating(false)} /></Modal>}
      {importing && <MarkdownProjectImport
        existingProjectNames={projects.map((project) => project.name)}
        onImport={importProject}
        onClose={() => setImporting(false)}
      />}
    </>
  );
}
