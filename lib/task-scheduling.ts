import { Task } from "@/types";

function addInterval(dateValue: string, task: Task): string {
  const date = new Date(`${dateValue}T00:00:00`);
  const day = date.getDate();
  const interval = task.recurrence?.interval ?? 1;

  if (task.recurrence?.frequency === "daily") date.setDate(day + interval);
  else if (task.recurrence?.frequency === "weekly") date.setDate(day + interval * 7);
  else if (task.recurrence?.frequency === "monthly") {
    date.setDate(1);
    date.setMonth(date.getMonth() + interval);
    const finalDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(day, finalDay));
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function shiftDate(dateValue: string, days: number): string {
  const date = new Date(`${dateValue}T00:00:00`);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function nextRecurringTask(task: Task, now: string): Task | null {
  if (!task.recurrence || !task.dueDate) return null;
  const dueDate = addInterval(task.dueDate, task);
  const shift = (Date.parse(`${dueDate}T00:00:00Z`) - Date.parse(`${task.dueDate}T00:00:00Z`)) / 86_400_000;

  return {
    ...task,
    id: crypto.randomUUID(),
    recurrenceSourceId: task.id,
    status: "todo",
    startDate: task.startDate ? shiftDate(task.startDate, shift) : "",
    dueDate,
    checklist: task.checklist.map((item) => ({ ...item, id: crypto.randomUUID(), done: false })),
    createdAt: now,
    updatedAt: now
  };
}
