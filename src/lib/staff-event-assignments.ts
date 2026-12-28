import type { PlannerEvent } from "./planner-events";
import type { PlannerTeamMember } from "./planner-team";

export function normaliseStaffEventIds(value: unknown): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some(id => typeof id !== "string" || !id.trim() || id.length > 200)) throw Error("Choose valid events for this staff member.");
  return [...new Set(value.map(id => id.trim()))];
}

export function automaticStaffAssignment(member: Pick<PlannerTeamMember, "id" | "name">, event: PlannerEvent): "Lead planner" | "Task assignee" | undefined {
  const matches = (value?: string) => value === member.id || value === member.name;
  if (matches(event.assignedTeamMember)) return "Lead planner";
  if (event.sections.tasks.some(task => task.status !== "archived" && task.status !== "canceled" && matches(task.assignee))) return "Task assignee";
}

export function staffAssignedToEvent(member: Pick<PlannerTeamMember, "id" | "name">, event: PlannerEvent, detail?: { assignedEventIds?: string[] }): boolean {
  return Boolean(detail?.assignedEventIds?.includes(event.id) || automaticStaffAssignment(member, event));
}
