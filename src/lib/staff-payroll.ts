import type { StaffDetail } from "./planner-business-workspace";

export type StaffPayrollSettings = {
  status: "joined" | "invited";
  nimiWeeklyLimit: number;
  nimiMonthlyLimit?: number;
  frequency: "monthly" | "fortnightly" | "contract";
  nextPayDate?: string;
  contractEnd?: string;
  bank?: { name: string; holder: string; last4: string };
};
export function validPayrollDate(value: string) { const date = new Date(`${value}T12:00:00Z`); return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value; }
export function validatePayrollSettings(value?: StaffPayrollSettings) {
  if (!value) return;
  if (!["joined", "invited"].includes(value.status) || !["monthly", "fortnightly", "contract"].includes(value.frequency) || !Number.isFinite(value.nimiWeeklyLimit) || value.nimiWeeklyLimit < 0) throw Error("Check the staff status, pay schedule and Nimi allowance.");
  if (value.nimiMonthlyLimit !== undefined && (!Number.isFinite(value.nimiMonthlyLimit) || value.nimiMonthlyLimit < 0)) throw Error("Check the monthly Nimi allowance.");
  if ([value.nextPayDate, value.contractEnd].some(date => date && !validPayrollDate(date))) throw Error("Choose a valid pay date.");
  if (value.frequency === "contract" && !value.contractEnd) throw Error("Add the contract end date.");
  if (value.bank && (!value.bank.name.trim() || !value.bank.holder.trim() || !/^\d{4}$/.test(value.bank.last4))) throw Error("Add the bank, account name and last four digits, or leave bank details empty.");
}
export function staffReadiness(detail?: StaffDetail): "ready" | "joined" | "invited" {
  if (detail?.payroll?.status === "invited") return "invited";
  const bank = detail?.payroll?.bank;
  return detail && detail.salary > 0 && Boolean(detail.email?.trim() || detail.phone?.trim()) && bank?.name.trim() && bank.holder.trim() && /^\d{4}$/.test(bank.last4) ? "ready" : "joined";
}
export const staffPayReady = (detail?: StaffDetail) => staffReadiness(detail) === "ready";
export function monthlySalary(detail?: StaffDetail) {
  if (!detail || detail.payroll?.status === "invited" || detail.payroll?.frequency === "contract") return 0;
  return Math.round(detail.salary * (detail.payroll?.frequency === "fortnightly" ? 26 / 12 : 1) * 100) / 100;
}
export function salaryCadence(detail: StaffDetail) { return detail.payroll?.frequency === "fortnightly" ? "every two weeks" : detail.payroll?.frequency === "contract" ? "contract" : "monthly"; }
