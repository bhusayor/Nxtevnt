"use client";

import { TaskDetailDialog } from "./task-detail-dialog";
import { appendTaskComment, moveTaskInPlan } from "@/lib/planner-task-moves";
import { isEventCancelled, isTaskActive, isTaskComplete, updatePlannerEvent, type EventItem, type PlannerEvent } from "@/lib/planner-events";
import { plannerTeamMemberName, usePlannerTeam } from "@/lib/planner-team";
import { taskCommentViewer } from "@/lib/task-comments";

/** Overview and workspace Tasks use the event's full task dialog. */
export function AttentionTaskDialog({ task, event, onClose, onCompleted }: { task: EventItem; event: PlannerEvent; onClose: () => void; onCompleted: () => void }) {
  const team = usePlannerTeam();
  function save(change: (current: PlannerEvent) => PlannerEvent) {
    try {
      let found = false;
      updatePlannerEvent(event.id, current => {
        if (isEventCancelled(current)) throw Error("Reopen this event before changing its tasks.");
        const latest = current.sections.tasks.find(entry => entry.id === task.id);
        if (!latest || !isTaskActive(latest)) throw Error("This task is no longer available.");
        found = true;
        return change(current);
      });
      return found;
    } catch { return false; }
  }
  return <TaskDetailDialog key={`${event.id}:${task.id}`} task={task} groups={event.taskGroups || []} eventId={event.id} eventName={event.name} clientName={event.clientName} assigneeName={plannerTeamMemberName(team, task.assignee) || "Unassigned"} eventHref={`/planner/events/${event.id}?section=tasks&task=${encodeURIComponent(task.id)}`} onClose={onClose}
    onSave={change => save(current => ({ ...current, sections: { ...current.sections, tasks: current.sections.tasks.map(entry => entry.id === task.id ? { ...entry, ...change } : entry) } }))}
    onMove={groupId => save(current => moveTaskInPlan(current, task.id, { groupId }))}
    onStatus={status => {
      const saved = save(current => moveTaskInPlan(current, task.id, { status }));
      if (saved && status === "completed" && !isTaskComplete(task)) onCompleted();
      return saved;
    }}
    onComment={body => save(current => appendTaskComment(current, task.id, { id: crypto.randomUUID(), body, author: taskCommentViewer(), authorRole: "team", createdAt: new Date().toISOString() }))} />;
}
