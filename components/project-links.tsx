import { GitBranch, Globe } from "lucide-react";
import { Project } from "@/types";

export function ProjectLinks({ project }: { project: Project }) {
  return (
    <div className="project-links" aria-label="Project links">
      {project.githubUrl
        ? <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" aria-label="GitHub repository" title="GitHub repository"><GitBranch size={16} /></a>
        : <span aria-label="GitHub repository not set" title="GitHub repository not set"><GitBranch size={16} /></span>}
      {project.liveDemoUrl
        ? <a href={project.liveDemoUrl} target="_blank" rel="noopener noreferrer" aria-label="Live demo" title="Live demo"><Globe size={16} /></a>
        : <span aria-label="Live demo not set" title="Live demo not set"><Globe size={16} /></span>}
    </div>
  );
}
