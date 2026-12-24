"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Library, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Project, ProjectResource } from "@/types";
import { useAppData } from "@/hooks/use-app-data";
import { Badge, Button, ConfirmDialog, EmptyState, Input, Modal } from "@/components/ui";
import { ProjectResourceForm } from "@/components/forms";

export function ResourceManager({ projectId }: { projectId?: string }) {
  const { resources, projects, dispatch } = useAppData();
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState(projectId ?? "all");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ProjectResource | null>(null);
  const [deleting, setDeleting] = useState<ProjectResource | null>(null);
  const selectedProject = projects.find((project) => project.id === projectId);

  const filteredResources = useMemo(() => resources.filter((resource) => {
    const searchable = [resource.name, resource.version, resource.url, resource.notes, ...resource.tags].join(" ").toLowerCase();
    return searchable.includes(search.toLowerCase()) &&
      (kindFilter === "all" || resource.kind === kindFilter) &&
      (projectId
        ? resource.projectIds.includes(projectId)
        : projectFilter === "all" || (projectFilter === ""
          ? resource.projectIds.length === 0
          : resource.projectIds.includes(projectFilter)));
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [resources, search, kindFilter, projectFilter, projectId]);

  function createResource(values: Omit<ProjectResource, "id" | "createdAt" | "updatedAt">) {
    const now = new Date().toISOString();
    dispatch({ type: "resource/add", resource: { ...values, id: crypto.randomUUID(), createdAt: now, updatedAt: now } });
    setCreating(false);
  }

  function updateResource(values: Omit<ProjectResource, "id" | "createdAt" | "updatedAt">) {
    if (!editing) return;
    dispatch({ type: "resource/update", resource: { ...editing, ...values, updatedAt: new Date().toISOString() } });
    setEditing(null);
  }

  function deleteResource() {
    if (!deleting) return;
    dispatch({ type: "resource/delete", id: deleting.id });
    setDeleting(null);
  }

  const addButton = <Button onClick={() => setCreating(true)}><Plus size={16} />Add resource</Button>;

  return (
    <>
      {projectId ? (
        <div className="section-toolbar resource-section-heading">
          <div>
            <h2 className="section-title">Libraries & references</h2>
            <p className="section-subtitle">Keep project dependencies and useful links ready to reuse.</p>
          </div>
          <div className="resource-section-actions"><Link href="/resources">Browse all</Link>{addButton}</div>
        </div>
      ) : (
        <div className="page-heading resource-heading">
          <div>
            <div className="eyebrow"><Library size={14} /> PROJECT KNOWLEDGE</div>
            <h1>Libraries & references</h1>
            <p>Save packages and useful links, then connect them to any project.</p>
          </div>
          {addButton}
        </div>
      )}

      <div className="resource-filters">
        <label className="search-field resource-search"><Search size={16} /><Input aria-label="Search resources" placeholder="Search libraries, links, notes, tags..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <select className="filter-select" aria-label="Filter by resource type" value={kindFilter} onChange={(event) => setKindFilter(event.target.value)}>
          <option value="all">All resource types</option>
          <option value="library">Libraries / packages</option>
          <option value="reference">References</option>
        </select>
        {!projectId && <select className="filter-select" aria-label="Filter by project" value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}>
          <option value="all">All projects</option>
          <option value="">Shared catalog</option>
          {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>}
        <span className="result-count" role="status" aria-live="polite" aria-atomic="true">{filteredResources.length} {filteredResources.length === 1 ? "resource" : "resources"}</span>
      </div>

      {filteredResources.length ? (
        <div className="resource-grid">
          {filteredResources.map((resource) => <ResourceCard
            key={resource.id}
            resource={resource}
            projects={projects}
            onEdit={() => setEditing(resource)}
            onDelete={() => setDeleting(resource)}
          />)}
        </div>
      ) : (
        <EmptyState
          icon={<Library size={22} />}
          title={resources.length ? "No resources match those filters" : projectId ? "No libraries or references yet" : "Start your shared resource catalog"}
          description={resources.length ? "Try changing the search or filters." : projectId ? "Add a package or reference here, then assign it to other projects whenever you need it." : "Save the packages and documentation you use so you can attach them to multiple projects."}
          action={!resources.length || projectId ? <Button variant="secondary" onClick={() => setCreating(true)}><Plus size={16} />Add resource</Button> : undefined}
        />
      )}

      {creating && <Modal title="Add a library or reference" description={selectedProject ? `Choose any projects that use this resource. ${selectedProject.name} is selected by default.` : "Save a package or link and connect it to one or more projects."} onClose={() => setCreating(false)} wide>
        <ProjectResourceForm projects={projects} initialProjectIds={projectId ? [projectId] : projectFilter && projectFilter !== "all" ? [projectFilter] : []} onSubmit={createResource} onCancel={() => setCreating(false)} />
      </Modal>}
      {editing && <Modal title="Edit library or reference" onClose={() => setEditing(null)} wide>
        <ProjectResourceForm initial={editing} projects={projects} onSubmit={updateResource} onCancel={() => setEditing(null)} />
      </Modal>}
      {deleting && <ConfirmDialog title="Delete resource?" description={`"${deleting.name}" will be removed from your shared library and every project using it.`} onClose={() => setDeleting(null)} onConfirm={deleteResource} />}
    </>
  );
}

function ResourceCard({
  resource,
  projects,
  onEdit,
  onDelete
}: {
  resource: ProjectResource;
  projects: Project[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  const assignedProjects = resource.projectIds
    .map((id) => projects.find((project) => project.id === id))
    .filter((project): project is Project => project !== undefined);

  return (
    <article className="resource-card">
      <div className="resource-card-header">
        <div className="resource-card-title">
          <Badge>{resource.kind === "library" ? "Library / package" : "Reference"}</Badge>
          <h3>{resource.name}</h3>
          {resource.kind === "library" && resource.version && <span className="resource-version">Version {resource.version}</span>}
        </div>
        <div className="resource-card-actions">
          <button type="button" aria-label={`Edit resource: ${resource.name}`} title="Edit resource" onClick={onEdit}><Pencil size={15} /></button>
          <button type="button" aria-label={`Delete resource: ${resource.name}`} title="Delete resource" onClick={onDelete}><Trash2 size={15} /></button>
        </div>
      </div>
      {resource.url && <a className="resource-url" href={resource.url} target="_blank" rel="noreferrer">{resource.url}<ExternalLink size={13} /></a>}
      {resource.notes && <p className="resource-notes">{resource.notes}</p>}
      <div className="resource-project-list" role="group" aria-label="Projects using this resource">
        {assignedProjects.length
          ? assignedProjects.map((project) => <Link key={project.id} href={`/projects/${project.id}`}><span className="project-dot" style={{ backgroundColor: project.color }} />{project.name}</Link>)
          : <span className="standalone-note">Shared catalog</span>}
      </div>
      {resource.tags.length > 0 && <div className="tag-row">{resource.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}</div>}
    </article>
  );
}
