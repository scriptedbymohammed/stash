"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BookOpen, CheckSquare, Pencil, Trash2 } from "lucide-react";
import { useAppData } from "@/hooks/use-app-data";
import { Project } from "@/types";
import { Button, Modal } from "@/components/ui";
import { ProjectForm } from "@/components/forms";
import { TaskManager } from "@/components/task-manager";
import { SnippetManager } from "@/components/snippet-manager";

export default function ProjectPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { projects, tasks, snippets, dispatch } = useAppData();
  const [tab, setTab] = useState<"tasks" | "snippets">("tasks");
  const [editing, setEditing] = useState(false);
  const project = projects.find((item) => item.id === params.id);

  if (!project) {
    return <div className="not-found"><Link className="back-link" href="/"><ArrowLeft size={16} />Back to dashboard</Link><h1>Project not found</h1><p>It may have been deleted, or this link may be out of date.</p></div>;
  }

  const currentProject = project;
  const projectTasks = tasks.filter((task) => task.projectId === currentProject.id);
  const doneCount = projectTasks.filter((task) => task.status === "done").length;
  const snippetCount = snippets.filter((snippet) => snippet.projectId === currentProject.id).length;

  function updateProject(values: Pick<Project, "name" | "description" | "color">) {
    dispatch({ type: "project/update", project: { ...currentProject, ...values, updatedAt: new Date().toISOString() } });
    setEditing(false);
  }
  function deleteProject() {
    if (window.confirm(`Delete "${currentProject.name}" and all its tasks and snippets? This cannot be undone.`)) {
      dispatch({ type: "project/delete", id: currentProject.id });
      router.push("/");
    }
  }

  return (
    <>
      <Link href="/" className="back-link"><ArrowLeft size={16} />All projects</Link>
      <div className="project-header">
        <div className="project-header-main"><span className="project-mark project-mark-large" style={{ backgroundColor: currentProject.color }}><CheckSquare size={22} /></span><div><div className="eyebrow">PROJECT SPACE</div><h1>{currentProject.name}</h1><p>{currentProject.description || "Your ideas, organized and moving forward."}</p></div></div>
        <div className="project-header-actions"><Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={15} />Edit</Button><Button variant="ghost" className="icon-button" title="Delete project" aria-label="Delete project" onClick={deleteProject}><Trash2 size={17} /></Button></div>
      </div>
      <div className="project-summary">
        <span>{projectTasks.length} {projectTasks.length === 1 ? "task" : "tasks"}</span><span className="summary-separator" /><span>{doneCount} completed</span><span className="summary-separator" /><span>{snippetCount} {snippetCount === 1 ? "snippet" : "snippets"}</span>
      </div>
      <div className="project-tabs" role="tablist" aria-label="Project sections">
        <button role="tab" aria-selected={tab === "tasks"} className={tab === "tasks" ? "active" : ""} onClick={() => setTab("tasks")}><CheckSquare size={16} />Tasks <span>{projectTasks.length}</span></button>
        <button role="tab" aria-selected={tab === "snippets"} className={tab === "snippets" ? "active" : ""} onClick={() => setTab("snippets")}><BookOpen size={16} />Snippets <span>{snippetCount}</span></button>
      </div>
      <div className="project-content">{tab === "tasks" ? <TaskManager projectId={currentProject.id} /> : <SnippetManager projectId={currentProject.id} />}</div>
      {editing && <Modal title="Edit project" description="Update the details for this project." onClose={() => setEditing(false)}><ProjectForm initial={currentProject} onSubmit={updateProject} onCancel={() => setEditing(false)} /></Modal>}
    </>
  );
}
