"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { plannerTeamMemberName, usePlannerTeam } from "@/lib/planner-team";
import type { EventItem } from "@/lib/planner-events";

export type TaskDetailsChange = Pick<EventItem, "title" | "detail" | "assignee" | "dueDate" | "priority" | "clientVisible">;
export function TaskDetailEditor({ task, onSave, onCancel }: { task: EventItem; onSave: (change: TaskDetailsChange) => boolean; onCancel: () => void }) {
  const team = usePlannerTeam();
  const [draft, setDraft] = useState<TaskDetailsChange>({ title: task.title, detail: task.detail || "", assignee: task.assignee, dueDate: task.dueDate || "", priority: task.priority || "medium", clientVisible: Boolean(task.clientVisible) });
  const [error, setError] = useState("");
  const assignees = [{ value: "unassigned", label: "Unassigned" }, ...team.map(member => ({ value: member.id, label: member.name }))];
  if (draft.assignee && !assignees.some(option => option.value === draft.assignee)) assignees.push({ value: draft.assignee, label: plannerTeamMemberName(team, draft.assignee) || "Former team member" });
  return <form aria-label="Edit task details" className="space-y-4 rounded-xl bg-background-subtle p-4" onSubmit={event => {
    event.preventDefault();
    if (!draft.title.trim()) { setError("Give this task a title."); return; }
    if (onSave({ ...draft, title: draft.title.trim(), detail: draft.detail?.trim() || undefined, dueDate: draft.dueDate || undefined })) onCancel();
    else setError("Couldn’t save these details. Please try again.");
  }}>
    <Input label="Task title" required value={draft.title} maxLength={120} onChange={event => setDraft({ ...draft, title: event.target.value })} />
    <Textarea label="Details" value={draft.detail} maxLength={500} rows={3} onChange={event => setDraft({ ...draft, detail: event.target.value })} />
    <div className="grid gap-4 sm:grid-cols-2"><Select label="Assignee" value={draft.assignee || "unassigned"} options={assignees} onValueChange={value => setDraft({ ...draft, assignee: value === "unassigned" ? undefined : value })} /><Select label="Priority" value={draft.priority || "medium"} options={[{ value: "high", label: "High" }, { value: "medium", label: "Medium" }, { value: "low", label: "Low" }]} onValueChange={value => setDraft({ ...draft, priority: value as EventItem["priority"] })} /></div>
    <Input label="Due date" type="date" optional value={draft.dueDate} onChange={event => setDraft({ ...draft, dueDate: event.target.value })} />
    <Switch label="Client-visible" checked={Boolean(draft.clientVisible)} onCheckedChange={value => setDraft({ ...draft, clientVisible: value })} />
    {error && <p role="alert" className="text-sm text-error">{error}</p>}
    <div className="flex justify-end gap-2"><Button type="button" size="sm" variant="outline" onClick={onCancel}>Cancel edit</Button><Button type="submit" size="sm">Save changes</Button></div>
  </form>;
}
