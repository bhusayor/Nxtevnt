import { currentEventDecisions, eventDecisionState } from "./event-decisions";
import type { BudgetItem } from "./planner-budget";
import { isTaskActive, isTaskComplete, type PlannerEvent } from "./planner-events";

export function compactOverviewMoney(value: number, currency: string) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency, notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(value);
}

export function eventOverviewSummary(event: PlannerEvent, items: BudgetItem[], today: string) {
  const tasks = event.sections.tasks.filter(isTaskActive);
  const pending = tasks.filter(task => !isTaskComplete(task));
  const budget = items.filter(item => item.status !== "cancelled");
  const decisions = currentEventDecisions(event);
  return {
    tasks: { total: tasks.length, done: tasks.filter(isTaskComplete).length, remaining: pending.length, overdue: pending.filter(task => task.dueDate && today && task.dueDate < today).length },
    budget: { total: budget.reduce((sum, item) => sum + Math.max(item.budgeted, item.invoiced, item.paid), 0), paid: budget.reduce((sum, item) => sum + item.paid, 0) },
    vendors: { total: budget.length, booked: budget.filter(item => item.vendorStatus === "booked").length },
    decisions: { total: decisions.length, decided: decisions.filter(item => eventDecisionState(item) === "confirmed").length, pendingClient: decisions.filter(item => eventDecisionState(item) === "pending-client").length },
  };
}
