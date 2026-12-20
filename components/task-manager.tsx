"use client";

import { useMemo, useState } from "react";
import { CalendarDays, Check, Clock3, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Priority, Task, TaskStatus } from "@/types";
import { useAppData } from "@/hooks/use-app-data";
import { Badge, Button, EmptyState, Input, Modal } from "@/components/ui";
import { QuickAdd, TaskForm } from "@/components/forms";

const statuses: { id: TaskStatus; label: string }[] = [
  { id: "todo", label: "To do" },
  { id: "in-progress", label: "In progress" },
  { id: "done", label: "Done" }
];
const priorityWeight: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

export function TaskManager({ projectId }: { projectId: string }) {
  const { tasks, dispatch } = useAppData();
  const [view, setView] = useState<"list" | "board">("list");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [sortBy, setSortBy] = useState("due");
  const [editing, setEditing] = useState<Task | null>(null);
  const [creating, setCreating] = useState(false);

  const projectTasks = useMemo(
    () => tasks.filter((task) => task.projectId === projectId),
    [tasks, projectId]
  );
  const tags = Array.from(new Set(projectTasks.flatMap((task) => task.tags))).sort();
  const filtered = useMemo(() => projectTasks.filter((task) => {
    const matchesSearch = `${task.title} ${task.description}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch &&
      (statusFilter === "all" || task.status === statusFilter) &&
      (priorityFilter === "all" || task.priority === priorityFilter) &&
      (tagFilter === "all" || task.tags.includes(tagFilter));
  }).sort((a, b) => {
    if (sortBy === "priority") return priorityWeight[a.priority] - priorityWeight[b.priority];
    if (sortBy === "created") return b.createdAt.localeCompare(a.createdAt);
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  }), [projectTasks, search, statusFilter, priorityFilter, tagFilter, sortBy]);

  function addTask(title: string) {
    const now = new Date().toISOString();
    dispatch({ type: "task/add", task: { id: crypto.randomUUID(), projectId, title, description: "", status: "todo", priority: "medium", dueDate: "", tags: [], checklist: [], links: [], createdAt: now, updatedAt: now } });
  }
  function createTask(values: Omit<Task, "id" | "createdAt" | "updatedAt">) {
    const now = new Date().toISOString();
    dispatch({ type: "task/add", task: { ...values, id: crypto.randomUUID(), createdAt: now, updatedAt: now } });
    setCreating(false);
  }
  function updateTask(values: Omit<Task, "id" | "createdAt" | "updatedAt">) {
    if (!editing) return;
    dispatch({ type: "task/update", task: { ...editing, ...values, updatedAt: new Date().toISOString() } });
    setEditing(null);
  }
  function changeStatus(task: Task, status: TaskStatus) {
    dispatch({ type: "task/update", task: { ...task, status, updatedAt: new Date().toISOString() } });
  }
  function deleteTask(task: Task) {
    if (window.confirm(`Delete "${task.title}"? This cannot be undone.`)) dispatch({ type: "task/delete", id: task.id });
  }

  return (
    <section>
      <div className="task-toolbar">
        <QuickAdd onAdd={addTask} />
        <div className="task-toolbar-actions">
          <div className="view-switch"><button type="button" className={view === "list" ? "selected" : ""} onClick={() => setView("list")}>List</button><button type="button" className={view === "board" ? "selected" : ""} onClick={() => setView("board")}>Board</button></div>
          <Button variant="secondary" onClick={() => setCreating(true)}><Plus size={16} />New task</Button>
        </div>
      </div>
      <div className="filter-bar">
        <label className="search-field"><Search size={16} /><Input aria-label="Search tasks" placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <select className="filter-select" aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="all">All statuses</option>{statuses.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}</select>
        <select className="filter-select" aria-label="Filter by priority" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}><option value="all">All priorities</option><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option></select>
        {tags.length > 0 && <select className="filter-select" aria-label="Filter by tag" value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}><option value="all">All tags</option>{tags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}</select>}
        <select className="filter-select sort-select" aria-label="Sort tasks" value={sortBy} onChange={(e) => setSortBy(e.target.value)}><option value="due">Due date</option><option value="priority">Priority</option><option value="created">Recently added</option></select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Check size={22} />} title={projectTasks.length ? "No tasks match those filters" : "A clear path starts here"} description={projectTasks.length ? "Try changing the search or filters." : "Add a task above or create one with more detail."} action={!projectTasks.length ? <Button variant="secondary" onClick={() => setCreating(true)}><Plus size={16} />Create your first task</Button> : undefined} />
      ) : view === "list" ? (
        <div className="task-list">{filtered.map((task) => <TaskCard key={task.id} task={task} onEdit={() => setEditing(task)} onDelete={() => deleteTask(task)} onStatusChange={(status) => changeStatus(task, status)} />)}</div>
      ) : (
        <div className="kanban-board">{statuses.map((status) => {
          const columnTasks = filtered.filter((task) => task.status === status.id);
          return <div className="kanban-column" key={status.id}><div className="kanban-heading"><span className={`status-dot status-${status.id}`} />{status.label}<span className="kanban-count">{columnTasks.length}</span></div><div className="kanban-cards">{columnTasks.map((task) => <TaskCard key={task.id} task={task} compact onEdit={() => setEditing(task)} onDelete={() => deleteTask(task)} onStatusChange={(nextStatus) => changeStatus(task, nextStatus)} />)}</div></div>;
        })}</div>
      )}
      {creating && <Modal title="Create a task" onClose={() => setCreating(false)} wide><TaskForm projectId={projectId} onSubmit={createTask} onCancel={() => setCreating(false)} /></Modal>}
      {editing && <Modal title="Edit task" onClose={() => setEditing(null)} wide><TaskForm initial={editing} projectId={projectId} onSubmit={updateTask} onCancel={() => setEditing(null)} /></Modal>}
    </section>
  );
}

function TaskCard({
  task,
  compact = false,
  onEdit,
  onDelete,
  onStatusChange
}: {
  task: Task;
  compact?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: TaskStatus) => void;
}) {
  const doneItems = task.checklist.filter((item) => item.done).length;
  const overdue = task.dueDate && task.dueDate < new Date().toISOString().slice(0, 10) && task.status !== "done";
  return (
    <article className={`task-card ${compact ? "task-card-compact" : ""}`}>
      <div className="task-card-main">
        <div className="task-card-title-row">
          <h3 className={task.status === "done" ? "task-done" : ""}>{task.title}</h3>
          <div className="task-actions"><button type="button" title="Edit task" aria-label={`Edit ${task.title}`} onClick={onEdit}><Pencil size={15} /></button><button type="button" title="Delete task" aria-label={`Delete ${task.title}`} onClick={onDelete}><Trash2 size={15} /></button></div>
        </div>
        {!compact && task.description && <p className="task-description">{task.description}</p>}
        {task.tags.length > 0 && <div className="tag-row">{task.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}</div>}
        <div className="task-meta">
          <Badge tone={task.priority}>{task.priority}<span className="priority-dot" /></Badge>
          {task.dueDate && <span className={`task-meta-item ${overdue ? "overdue" : ""}`}><CalendarDays size={14} />{overdue ? "Overdue · " : ""}{new Date(`${task.dueDate}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>}
          {task.estimate !== undefined && <span className="task-meta-item"><Clock3 size={14} />{task.estimate}h</span>}
          {task.checklist.length > 0 && <span className="task-meta-item"><Check size={14} />{doneItems}/{task.checklist.length}</span>}
        </div>
      </div>
      <label className="status-control"><span className="sr-only">Task status</span><select value={task.status} onChange={(e) => onStatusChange(e.target.value as TaskStatus)} aria-label={`Status for ${task.title}`}><option value="todo">To do</option><option value="in-progress">In progress</option><option value="done">Done</option></select></label>
    </article>
  );
}
