import { completePlannerTask, getPlannerEventById, isEventCancelled, isTaskActive, isTaskComplete, taskStatus, updatePlannerEvent, type EventItem, type EventTaskGroup, type PlannerEvent, type TaskStatus } from "./planner-events";
import { taskSummary } from "./task-summary";

export type TaskWheelFilter = { source:"tasks"|"milestones"; value:TaskStatus|"overdue" };
export type WorkspaceMilestone = { event:PlannerEvent; group:EventTaskGroup; status:"todo"|"in-progress"|"completed"; overdue:boolean };
export type WorkspaceTask = { event:PlannerEvent; task:EventItem; milestone?:WorkspaceMilestone };
export function workspaceMilestones(events:readonly PlannerEvent[],today:string):WorkspaceMilestone[] {
 return events.flatMap(event=>(event.taskGroups??[]).map(group=>{
  const summary=taskSummary(event.sections.tasks.filter(task=>task.groupId===group.id),today);
  const completed=summary.total>0&&summary.counts.completed===summary.total;
  const started=summary.counts.completed>0||summary.counts["in-progress"]>0||summary.counts.blocked>0;
  return {event,group,status:completed?"completed" as const:started?"in-progress" as const:"todo" as const,overdue:!completed&&(summary.overdue>0||Boolean(group.dueDate&&group.dueDate<today))};
 }));
}
export function workspaceTasks(events:readonly PlannerEvent[],today:string):WorkspaceTask[] {
 const milestones=workspaceMilestones(events,today);
 return events.flatMap(event=>event.sections.tasks.filter(isTaskActive).map(task=>({event,task,milestone:milestones.find(row=>row.event.id===event.id&&row.group.id===task.groupId)})));
}
export function matchesTaskWheel(row:WorkspaceTask,filter:TaskWheelFilter|null,today:string) {
 if(!filter)return true;
 if(filter.source==="milestones")return Boolean(row.milestone&&(filter.value==="overdue"?row.milestone.overdue&&!isTaskComplete(row.task):row.milestone.status===filter.value));
 return filter.value==="overdue"?!isTaskComplete(row.task)&&Boolean(row.task.dueDate&&row.task.dueDate<today):taskStatus(row.task)===filter.value;
}
/** Undo only this completion and never overwrite a task changed since then. */
export function taskCompletionUndo(eventId:string,before:EventItem) {
 const completed=getPlannerEventById(eventId)?.sections.tasks.find(task=>task.id===before.id);
 if(!completed||!isTaskComplete(completed))throw Error("This task could not be completed.");
 const snapshot=JSON.stringify(completed);
 return ()=>{
  const current=getPlannerEventById(eventId);
  if(!current||isEventCancelled(current)||JSON.stringify(current.sections.tasks.find(task=>task.id===before.id))!==snapshot)throw Error("This task changed after completion. Open it to review the latest details.");
  updatePlannerEvent(eventId,event=>({...event,sections:{...event.sections,tasks:event.sections.tasks.map(task=>task.id===before.id?{...task,status:before.status,done:before.done}:task)}}));
 };
}
export function completeWorkspaceTask(eventId:string,taskId:string) {
 const before=getPlannerEventById(eventId)?.sections.tasks.find(task=>task.id===taskId);
 if(!before||!isTaskActive(before)||isTaskComplete(before))throw Error("This task is no longer open.");
 completePlannerTask(eventId,taskId);
 return taskCompletionUndo(eventId,before);
}
