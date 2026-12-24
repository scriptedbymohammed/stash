"use client";

import { useMemo, useState } from "react";
import type { DragEvent, KeyboardEvent as ReactKeyboardEvent } from "react";
import { CalendarDays, Check, Clock3, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Priority, Task, TaskStatus } from "@/types";
import { useAppData } from "@/hooks/use-app-data";
import { Badge, Button, ConfirmDialog, EmptyState, Input, Modal } from "@/components/ui";
import { QuickAdd, TaskForm } from "@/components/forms";
import { nextRecurringTask } from "@/lib/task-scheduling";

const statuses: { id: TaskStatus; label: string }[] = [
  { id: "todo", label: "To do" },
  { id: "in-progress", label: "In progress" },
  { id: "done", label: "Done" }
];
const priorityWeight: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

function localDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function displayDate(value: string): string {
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function TaskManager({ projectId }: { projectId: string }) {
  const { tasks, dispatch } = useAppData();
  const [view, setView] = useState<"list" | "board" | "timeline">("list");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [sortBy, setSortBy] = useState("due");
  const [editing, setEditing] = useState<Task | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState("");
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);

  const projectTasks = useMemo(
    () => tasks.filter((task) => task.projectId === projectId),
    [tasks, projectId]
  );
  const tags = Array.from(new Set(projectTasks.flatMap((task) => task.tags))).sort();

  function hasIncompleteDependencies(dependencyIds: string[]): boolean {
    const blockers = dependencyIds
      .map((id) => projectTasks.find((item) => item.id === id))
      .filter((item): item is Task => item !== undefined && item.status !== "done");
    if (!blockers.length) return false;
    window.alert(`Complete ${blockers.map((item) => `"${item.title}"`).join(", ")} first.`);
    return true;
  }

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
  const timelineTasks = filtered.filter((task) => task.startDate || task.dueDate)
    .sort((a, b) => (a.startDate || a.dueDate).localeCompare(b.startDate || b.dueDate));
  const unscheduledTasks = filtered.filter((task) => !task.startDate && !task.dueDate);

  function renderTaskCard(task: Task, compact = false, draggable = false) {
    const dependencyBlockers = task.dependsOn
      .map((id) => projectTasks.find((item) => item.id === id))
      .filter((item): item is Task => item !== undefined && item.status !== "done");
    return <TaskCard
      key={task.id}
      task={task}
      compact={compact}
      draggable={draggable}
      onDragStart={draggable ? (event) => startDragging(task, event) : undefined}
      onDragEnd={draggable ? () => { setDraggedTaskId(null); setDragOverStatus(null); } : undefined}
      onEdit={() => setEditing(task)}
      onDelete={() => deleteTask(task)}
      onStatusChange={(status) => changeStatus(task, status)}
      onChecklistToggle={(itemId) => toggleChecklistItem(task, itemId)}
      dependencyBlockers={dependencyBlockers}
    />;
  }

  function addTask(title: string) {
    const now = new Date().toISOString();
    dispatch({ type: "task/add", task: { id: crypto.randomUUID(), projectId, title, description: "", status: "todo", priority: "medium", startDate: "", dueDate: "", recurrence: null, dependsOn: [], tags: [], checklist: [], links: [], createdAt: now, updatedAt: now } });
  }
  function createTask(values: Omit<Task, "id" | "createdAt" | "updatedAt">) {
    if (values.status === "done" && hasIncompleteDependencies(values.dependsOn)) return;
    const now = new Date().toISOString();
    dispatch({ type: "task/add", task: { ...values, id: crypto.randomUUID(), createdAt: now, updatedAt: now } });
    setCreating(false);
  }
  function updateTask(values: Omit<Task, "id" | "createdAt" | "updatedAt">) {
    if (!editing) return;
    if (values.status === "done" && hasIncompleteDependencies(values.dependsOn)) return;
    dispatch({ type: "task/update", task: { ...editing, ...values, updatedAt: new Date().toISOString() } });
    setEditing(null);
  }
  function changeStatus(task: Task, status: TaskStatus) {
    if (status === "done" && hasIncompleteDependencies(task.dependsOn)) return;

    const now = new Date().toISOString();
    dispatch({ type: "task/update", task: { ...task, status, updatedAt: now } });
    setStatusAnnouncement(`${task.title} moved to ${statuses.find((item) => item.id === status)?.label ?? status}.`);
    if (task.status !== "done" && status === "done") {
      const next = nextRecurringTask(task, now);
      if (next && !projectTasks.some((candidate) => candidate.recurrenceSourceId === task.id)) {
        dispatch({ type: "task/add", task: next });
      }
    }
  }
  function toggleChecklistItem(task: Task, itemId: string) {
    dispatch({
      type: "task/update",
      task: {
        ...task,
        checklist: task.checklist.map((item) => item.id === itemId ? { ...item, done: !item.done } : item),
        updatedAt: new Date().toISOString()
      }
    });
  }
  function startDragging(task: Task, event: DragEvent<HTMLElement>) {
    setDraggedTaskId(task.id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", task.id);
  }
  function dropOnStatus(status: TaskStatus, event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const taskId = event.dataTransfer.getData("text/plain") || draggedTaskId;
    const task = projectTasks.find((item) => item.id === taskId);
    if (task && task.status !== status) changeStatus(task, status);
    setDraggedTaskId(null);
    setDragOverStatus(null);
  }
  function deleteTask(task: Task) {
    setDeleting(task);
  }
  function confirmDeleteTask() {
    if (!deleting) return;
    dispatch({ type: "task/delete", id: deleting.id });
    setDeleting(null);
  }

  return (
    <section>
      <div className="task-toolbar">
        <QuickAdd onAdd={addTask} />
        <div className="task-toolbar-actions">
          <div className="view-switch"><button type="button" className={view === "list" ? "selected" : ""} onClick={() => setView("list")}>List</button><button type="button" className={view === "board" ? "selected" : ""} onClick={() => setView("board")}>Board</button><button type="button" className={view === "timeline" ? "selected" : ""} onClick={() => setView("timeline")}>Timeline</button></div>
          <Button variant="secondary" onClick={() => setCreating(true)}><Plus size={16} />New task</Button>
        </div>
      </div>
      <p className="task-shortcut-hint">Press / to search. Focus a task and press X to mark it done.</p>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        Showing {filtered.length} {filtered.length === 1 ? "task" : "tasks"}
        {search ? ` matching ${search}` : ""}
        {statusFilter !== "all" ? `, status ${statuses.find((item) => item.id === statusFilter)?.label ?? statusFilter}` : ""}
        {priorityFilter !== "all" ? `, ${priorityFilter} priority` : ""}
        {tagFilter !== "all" ? `, tag ${tagFilter}` : ""}.
        {` Sorted by ${sortBy === "due" ? "due date" : sortBy === "priority" ? "priority" : "recently added"}.`}
      </p>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{statusAnnouncement}</p>
      <div className="filter-bar">
        <label className="search-field"><Search size={16} /><Input aria-label="Search tasks" aria-keyshortcuts="/" title="Press / to focus search" placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <select className="filter-select" aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="all">All statuses</option>{statuses.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}</select>
        <select className="filter-select" aria-label="Filter by priority" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}><option value="all">All priorities</option><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option></select>
        {tags.length > 0 && <select className="filter-select" aria-label="Filter by tag" value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}><option value="all">All tags</option>{tags.map((tag) => <option key={tag} value={tag}>{tag}</option>)}</select>}
        <select className="filter-select sort-select" aria-label="Sort tasks" value={sortBy} onChange={(e) => setSortBy(e.target.value)}><option value="due">Due date</option><option value="priority">Priority</option><option value="created">Recently added</option></select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Check size={22} />} title={projectTasks.length ? "No tasks match those filters" : "A clear path starts here"} description={projectTasks.length ? "Try changing the search or filters." : "Add a task above or create one with more detail."} action={!projectTasks.length ? <Button variant="secondary" onClick={() => setCreating(true)}><Plus size={16} />Create your first task</Button> : undefined} />
      ) : view === "list" ? (
        <div className="task-list">{filtered.map((task) => renderTaskCard(task))}</div>
      ) : view === "board" ? (
        <div className="kanban-board">{statuses.map((status) => {
          const columnTasks = filtered.filter((task) => task.status === status.id);
          return <div
            className={`kanban-column ${dragOverStatus === status.id ? "kanban-column-drag-over" : ""}`}
            key={status.id}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setDragOverStatus(status.id);
            }}
            onDrop={(event) => dropOnStatus(status.id, event)}
          >
            <div className="kanban-heading"><span className={`status-dot status-${status.id}`} />{status.label}<span className="kanban-count">{columnTasks.length}</span></div>
            <div className="kanban-cards">{columnTasks.map((task) => renderTaskCard(task, true, true))}</div>
          </div>;
        })}</div>
      ) : (
        <div className="task-timeline">
          {timelineTasks.length > 0 ? timelineTasks.map((task) => <div className="timeline-entry" key={task.id}>
            <div className="timeline-date">{task.startDate && task.dueDate ? `${displayDate(task.startDate)} – ${displayDate(task.dueDate)}` : displayDate(task.startDate || task.dueDate)}</div>
            {renderTaskCard(task)}
          </div>) : <p className="timeline-empty">Add start or due dates to place tasks on the timeline.</p>}
          {unscheduledTasks.length > 0 && <section className="timeline-unscheduled"><h3>Unscheduled</h3><div className="task-list">{unscheduledTasks.map((task) => renderTaskCard(task))}</div></section>}
        </div>
      )}
      {creating && <Modal title="Create a task" onClose={() => setCreating(false)} wide><TaskForm projectId={projectId} projectTasks={projectTasks} onSubmit={createTask} onCancel={() => setCreating(false)} /></Modal>}
      {editing && <Modal title="Edit task" onClose={() => setEditing(null)} wide><TaskForm initial={editing} projectId={projectId} projectTasks={projectTasks} onSubmit={updateTask} onCancel={() => setEditing(null)} /></Modal>}
      {deleting && <ConfirmDialog title="Delete task?" description={`"${deleting.title}" will be permanently deleted. Tasks that depend on it will no longer be blocked by it.`} onClose={() => setDeleting(null)} onConfirm={confirmDeleteTask} />}
    </section>
  );
}

function TaskCard({
  task,
  compact = false,
  draggable = false,
  onDragStart,
  onDragEnd,
  onEdit,
  onDelete,
  onStatusChange,
  onChecklistToggle,
  dependencyBlockers = []
}: {
  task: Task;
  compact?: boolean;
  draggable?: boolean;
  onDragStart?: (event: DragEvent<HTMLElement>) => void;
  onDragEnd?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: TaskStatus) => void;
  onChecklistToggle?: (itemId: string) => void;
  dependencyBlockers?: Task[];
}) {
  const doneItems = task.checklist.filter((item) => item.done).length;
  const overdue = task.dueDate && task.dueDate < localDateString(new Date()) && task.status !== "done";
  const recurrenceUnit = task.recurrence?.frequency === "daily" ? "day" : task.recurrence?.frequency === "weekly" ? "week" : "month";
  return (
    <article
      className={`task-card ${compact ? "task-card-compact" : ""}`}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      tabIndex={0}
      aria-label={`${task.title}. Press X to mark complete.`}
      aria-keyshortcuts="X"
      onKeyDown={(event: ReactKeyboardEvent<HTMLElement>) => {
        if (event.target !== event.currentTarget || event.key.toLowerCase() !== "x" || task.status === "done") return;
        event.preventDefault();
        onStatusChange("done");
      }}
    >
      <div className="task-card-main">
        <div className="task-card-title-row">
          <h3 className={task.status === "done" ? "task-done" : ""}>{task.title}</h3>
          <div className="task-actions"><button type="button" title="Edit task" aria-label={`Edit task: ${task.title}`} onClick={onEdit}><Pencil size={15} /></button><button type="button" title="Delete task" aria-label={`Delete task: ${task.title}`} onClick={onDelete}><Trash2 size={15} /></button></div>
        </div>
        {!compact && task.description && <p className="task-description">{task.description}</p>}
        {task.tags.length > 0 && <div className="tag-row">{task.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}</div>}
        <div className="task-meta">
          <Badge tone={task.priority}>{task.priority}<span className="priority-dot" /></Badge>
          {task.startDate && <span className="task-meta-item"><CalendarDays size={14} />Starts {displayDate(task.startDate)}</span>}
          {task.dueDate && <span className={`task-meta-item ${overdue ? "overdue" : ""}`}><CalendarDays size={14} />{overdue ? "Overdue · " : ""}{displayDate(task.dueDate)}</span>}
          {task.estimate !== undefined && <span className="task-meta-item"><Clock3 size={14} />{task.estimate}h</span>}
          {task.checklist.length > 0 && <span className="task-meta-item"><Check size={14} />{doneItems}/{task.checklist.length}</span>}
          {dependencyBlockers.length > 0 && <span className="task-meta-item dependency-warning">Blocked by {dependencyBlockers.length}</span>}
          {task.recurrence && <Badge>Every {task.recurrence.interval} {recurrenceUnit}{task.recurrence.interval === 1 ? "" : "s"}</Badge>}
        </div>
        {task.checklist.length > 0 && <div className="task-checklist">
          <div className="task-checklist-heading"><span>Checklist</span><span>{doneItems}/{task.checklist.length}</span></div>
          <div className="progress-track" role="progressbar" aria-label={`${task.title} checklist progress`} aria-valuenow={Math.round((doneItems / task.checklist.length) * 100)} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${(doneItems / task.checklist.length) * 100}%` }} /></div>
          <div className="checklist-items">{task.checklist.map((item) => <label className="checklist-item" key={item.id}>
            <input type="checkbox" checked={item.done} aria-label={`Complete ${item.text}`} onChange={() => onChecklistToggle?.(item.id)} />
            <span className={item.done ? "checklist-done" : ""}>{item.text}</span>
          </label>)}</div>
        </div>}
      </div>
      <label className="status-control"><span className="sr-only">Task status</span><select value={task.status} onChange={(e) => onStatusChange(e.target.value as TaskStatus)} aria-label={`Status for ${task.title}`}><option value="todo">To do</option><option value="in-progress">In progress</option><option value="done">Done</option></select></label>
    </article>
  );
}
