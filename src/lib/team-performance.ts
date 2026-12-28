import { isTaskActive, isTaskComplete, type PlannerEvent } from "./planner-events";
import type { StaffCheckIn } from "./planner-business-workspace";
import type { PlannerTeamMember } from "./planner-team";

export const checkInRatings = ["Outstanding", "Strong", "Steady", "Slipping", "Struggling"] as const;
export function checkInRatingLabel(rating: StaffCheckIn["rating"]) { return rating === "Needs support" ? "Slipping" : rating; }
export function monthLabel(month: string, short = false) { return new Intl.DateTimeFormat("en-GB", { month: short ? "short" : "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`)); }
export function monthName(month: string) { return new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(new Date(`${month}-01T12:00:00Z`)); }
export function firstCheckInMonth(createdAt: string) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(createdAt)) return "";
  const date = new Date(`${createdAt.slice(0,7)}-01T12:00:00Z`);
  if (!Number.isFinite(date.getTime())) return "";
  date.setUTCMonth(date.getUTCMonth() + 1);
  return date.toISOString().slice(0,7);
}
export function canCheckIn(member: PlannerTeamMember, month: string) { const first = firstCheckInMonth(member.createdAt); return !first || month >= first; }
export function performanceRows(members: readonly PlannerTeamMember[], events: readonly PlannerEvent[], records: readonly StaffCheckIn[], month: string, today: string) {
  const activeEvents = events.filter(event => !event.cancelledAt && event.stage !== "prospect");
  return members.filter(member => !member.isOwner).map(member => {
    const assigned = (value?: string) => value === member.id || value === member.name;
    const tasks = activeEvents.flatMap(event => event.sections.tasks).filter(task => isTaskActive(task) && !isTaskComplete(task) && assigned(task.assignee));
    const history = records.filter(record => record.memberId === member.id);
    return { member, eligible: canCheckIn(member,month) || history.some(record => record.month === month), current: history.find(record => record.month === month), latest: history.filter(record => record.month <= month).sort((a,b) => b.month.localeCompare(a.month))[0], history, leading: activeEvents.filter(event => assigned(event.assignedTeamMember)).length, openTasks: tasks.length, overdue: tasks.filter(task => task.dueDate && task.dueDate < today).length };
  });
}
