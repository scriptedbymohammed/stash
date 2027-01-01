import Link from "next/link";
import { ArrowUpRight, CheckCircle2, CircleDashed, ListTodo } from "lucide-react";
import { Project, Task } from "@/types";
import { ProjectLinks } from "@/components/project-links";

export function ProjectCard({ project, tasks }: { project: Project; tasks: Task[] }) {
  const done = tasks.filter((task) => task.status === "done").length;
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const active = tasks.filter((task) => task.status !== "done").length;
  return (
    <article className="project-card">
      <Link href={`/projects/${project.id}`} className="project-card-main">
        <div className="project-card-top">
          <span className="project-mark" style={{ backgroundColor: project.color }}><CircleDashed size={19} /></span>
          <ArrowUpRight size={18} className="project-arrow" />
        </div>
        <h3>{project.name}</h3>
        <p className="project-description">{project.description || "A new space for your ideas and work."}</p>
        <div className="project-progress-label"><span>Progress</span><span>{progress}%</span></div>
        <div className="progress-track"><div style={{ width: `${progress}%`, backgroundColor: project.color }} /></div>
        <div className="project-stats">
          <span><ListTodo size={15} />{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span>
          <span><CheckCircle2 size={15} />{done} done</span>
          <span className="project-open-count">{active} open</span>
        </div>
      </Link>
      <ProjectLinks project={project} />
    </article>
  );
}
