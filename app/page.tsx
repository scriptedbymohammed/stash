"use client";

import { useState } from "react";
import { FolderKanban, Plus, Sparkles } from "lucide-react";
import { useAppData } from "@/hooks/use-app-data";
import { Project } from "@/types";
import { ProjectCard } from "@/components/project-card";
import { ProjectForm } from "@/components/forms";
import { Button, EmptyState, Modal } from "@/components/ui";

export default function DashboardPage() {
  const { projects, tasks, dispatch } = useAppData();
  const [creating, setCreating] = useState(false);

  function createProject(values: Pick<Project, "name" | "description" | "color">) {
    const now = new Date().toISOString();
    dispatch({ type: "project/add", project: { ...values, id: crypto.randomUUID(), createdAt: now, updatedAt: now } });
    setCreating(false);
  }

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.status === "done").length;

  return (
    <>
      <div className="page-heading dashboard-heading">
        <div><div className="eyebrow"><Sparkles size={14} /> YOUR WORKSPACE</div><h1>Good things take <span>focus.</span></h1><p>Keep your projects moving, one step at a time.</p></div>
        <Button onClick={() => setCreating(true)}><Plus size={17} />New project</Button>
      </div>
      <div className="overview-strip">
        <div><span className="overview-icon"><FolderKanban size={18} /></span><div><strong>{projects.length}</strong><span>Projects</span></div></div>
        <div><span className="overview-icon"><Sparkles size={18} /></span><div><strong>{totalTasks ? `${completedTasks}/${totalTasks}` : "0"}</strong><span>Tasks completed</span></div></div>
      </div>
      <div className="section-toolbar project-section-toolbar"><div><h2 className="section-title">Your projects</h2><p className="section-subtitle">A little structure for your big ideas.</p></div>{projects.length > 0 && <Button variant="secondary" onClick={() => setCreating(true)}><Plus size={16} />Add project</Button>}</div>
      {projects.length ? <div className="project-grid">{projects.map((project) => <ProjectCard key={project.id} project={project} tasks={tasks.filter((task) => task.projectId === project.id)} />)}</div> : <EmptyState icon={<FolderKanban size={22} />} title="Start with a project" description="Create a home for the work you want to move forward." action={<Button onClick={() => setCreating(true)}><Plus size={16} />Create your first project</Button>} />}
      {creating && <Modal title="Create a project" description="Give your project a home in Orbit." onClose={() => setCreating(false)}><ProjectForm onSubmit={createProject} onCancel={() => setCreating(false)} /></Modal>}
    </>
  );
}
