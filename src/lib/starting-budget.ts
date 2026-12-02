import type { CostCity, CostEventType, CostRange, CostStyle } from "@/components/landing/public-cost-estimate";

export const budgetRoles = ["planner", "client", "vendor"] as const;
export type BudgetRole = typeof budgetRoles[number];

export const budgetRoleLabels = { planner: "Planner", client: "Client", vendor: "Vendor" };

type BudgetLine = CostRange & { group: string; name: string; amount: number; notes: string };
export type StartingBudget = CostRange & {
  eventType: CostEventType;
  city: CostCity;
  level: CostStyle;
  guests: number;
  lines: BudgetLine[];
};

const pendingKey = "nxtevnt.starting-budget.pending";
const savedKey = (role: BudgetRole) => `nxtevnt.starting-budget.${role}`;

export function isBudgetRole(value: string | null): value is BudgetRole {
  return budgetRoles.some(role => value === role);
}

function readBudget(key: string, storage: "sessionStorage" | "localStorage" = "sessionStorage") {
  try {
    const data = JSON.parse(window[storage].getItem(key) || "null") as { role: BudgetRole; budget: StartingBudget } | null;
    if (data && isBudgetRole(data.role) && data.budget && Array.isArray(data.budget.lines)) return data;
  } catch { /* The signup preview can run with browser storage disabled. */ }
  return null;
}

export function stageStartingBudget(role: BudgetRole, budget: StartingBudget) {
  window.sessionStorage.setItem(pendingKey, JSON.stringify({ role, budget }));
}

export function hasStagedStartingBudget(role: BudgetRole) {
  return readBudget(pendingKey)?.role === role;
}

export function startingBudgetRoleFromSearch(search: string) {
  const role = new URLSearchParams(search).get("starting-budget");
  return isBudgetRole(role) && hasStagedStartingBudget(role) ? role : undefined;
}

export function finishStartingBudgetSignup(role: BudgetRole) {
  const pending = readBudget(pendingKey);
  if (!pending || pending.role !== role) return false;
  window.localStorage.setItem(savedKey(role), JSON.stringify(pending));
  window.sessionStorage.setItem("nxtevnt-account-type", role);
  window.sessionStorage.removeItem(pendingKey);
  return true;
}

export function readStartingBudget(role: BudgetRole) {
  return (readBudget(savedKey(role), "localStorage") ?? readBudget(savedKey(role)))?.budget ?? null;
}

export function budgetCsv(rows: (string | number)[][]) {
  const header = ["Budget Group", "Budget Item", "Budgeted Amount", "Low estimate (NGN)", "High estimate (NGN)", "Notes"];
  const csv = [header, ...rows].map(row => row.map(value => {
    const text = String(value);
    const safe = typeof value === "string" && /^[\s]*[=+\-@]/.test(text) ? "'" + text : text;
    return `"${safe.replaceAll('"', '""')}"`;
  }).join(",")).join("\r\n");
  return `data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFF" + csv)}`;
}

export function startingBudgetCsv(budget: StartingBudget) {
  return budgetCsv(budget.lines.map(({ group, name, amount, low, high, notes }) => [group, name, amount, low, high, notes]));
}
