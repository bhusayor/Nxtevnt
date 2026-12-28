"use client";
import { useSyncExternalStore } from "react";
import { businessViewer } from "./planner-business-workspace";
import { budgetToday, currencies } from "./planner-budget";

import { validPayrollDate } from "./staff-payroll";
export { staffReadiness, staffPayReady, monthlySalary, salaryCadence } from "./staff-payroll";
export type { StaffPayrollSettings } from "./staff-payroll";
export { validPayrollDate, validatePayrollSettings } from "./staff-payroll";

export type PayrollPayment = { id: string; memberId: string; name: string; date: string; amount: number; currency: string; reference?: string; kind?: "Salary" | "Bonus" | "Other"; note?: string; method?: "Bank transfer" | "Cash" | "Other" };
export type PayrollTestAttempt = PayrollPayment & { outcome: "success" | "declined"; createdAt: string };
type Payroll = { nextDate: string; payments: PayrollPayment[]; testAttempts?: PayrollTestAttempt[]; waitlistEmail?: string };
const key = "nxtevnt.planner.payroll.v1", change = "nxtevnt:payroll-changed";
const empty: Payroll = { nextDate: "", payments: [] };
let raw: string | null | undefined, cached = empty;
export function readPayroll(): Payroll {
  if (typeof window === "undefined") return empty;
  try {
    const next = localStorage.getItem(key); if (next === raw) return cached;
    const value = next ? JSON.parse(next) : empty;
    cached = { nextDate: typeof value.nextDate === "string" ? value.nextDate : "", payments: Array.isArray(value.payments) ? value.payments.filter((p: PayrollPayment) => p && p.id && p.memberId && validPayrollDate(p.date) && Number.isFinite(p.amount) && p.amount > 0 && p.currency) : [], testAttempts: Array.isArray(value.testAttempts) ? value.testAttempts.filter((p: PayrollTestAttempt) => p && p.id && p.memberId && ["success", "declined"].includes(p.outcome) && Number.isFinite(p.amount) && p.amount > 0) : [], waitlistEmail: value.waitlistEmail };
    raw = next; return cached;
  } catch { return empty; }
}
function subscribe(cb: () => void) { window.addEventListener(change, cb); window.addEventListener("storage", cb); return () => { window.removeEventListener(change, cb); window.removeEventListener("storage", cb); }; }
export function usePayroll() { return useSyncExternalStore(subscribe, readPayroll, () => empty); }
function savePayroll(value: Payroll) {
  if (businessViewer() !== "owner") throw Error("Only the owner can manage payroll.");
  localStorage.setItem(key, JSON.stringify(value)); raw = undefined; window.dispatchEvent(new Event(change));
}
export function saveNextPayDate(date: string) { if (!validPayrollDate(date)) throw Error("Choose a valid date."); savePayroll({ ...readPayroll(), nextDate: date }); }
export function recordPayrollPayment(payment: Omit<PayrollPayment, "id">, submissionId?:string) {
  if (businessViewer() !== "owner") throw Error("Only the owner can manage payroll.");
  validatePayment(payment);
  const entry = { ...payment, reference: payment.reference?.trim(), note:payment.note?.trim(), id: submissionId || crypto.randomUUID() };
  const existing=readPayroll().payments.find(row=>row.id===entry.id);
  if(existing) {
    if (["memberId","name","date","amount","currency","reference","kind","note","method"].some(key=>existing[key as keyof PayrollPayment]!==entry[key as keyof PayrollPayment])) throw Error("This payment was already recorded with different details.");
    return existing;
  }
  savePayroll({ ...readPayroll(), payments: [...readPayroll().payments, entry] }); return entry;
}
function validatePayment(payment: Omit<PayrollPayment,"id">) {
  if (!payment.memberId || payment.memberId === "owner" || !payment.name.trim() || !validPayrollDate(payment.date) || payment.date > budgetToday() || !Number.isFinite(payment.amount) || payment.amount <= 0 || !Number.isSafeInteger(Math.round(payment.amount*100)) || Math.abs(payment.amount*100-Math.round(payment.amount*100))>.001 || !currencies.some(c => c.code === payment.currency)) throw Error("Choose a staff member, a past or current date and a valid amount and currency.");
  if (payment.kind && !["Salary","Bonus","Other"].includes(payment.kind)) throw Error("Choose Salary, Bonus or Other.");
  if ((payment.note?.length||0)>2000 || (payment.reference?.length||0)>200) throw Error("Keep notes within 2,000 characters and references within 200.");
}
/** Test attempts are deliberately separate: a checkout walkthrough never changes paid totals. */
export function recordPayrollTestAttempt(payment: Omit<PayrollPayment,"id">, outcome: PayrollTestAttempt["outcome"]) {
  validatePayment(payment);
  if (!["success","declined"].includes(outcome)) throw Error("Choose a test outcome.");
  const entry:PayrollTestAttempt={...payment,id:crypto.randomUUID(),reference:`TEST-${crypto.randomUUID().slice(0,8).toUpperCase()}`,outcome,createdAt:new Date().toISOString()};
  savePayroll({...readPayroll(),testAttempts:[...(readPayroll().testAttempts||[]),entry]});return entry;
}
export function joinPayrollWaitlist(email: string) { if (!/^\S+@\S+\.\S+$/.test(email)) throw Error("Enter a valid email address."); savePayroll({ ...readPayroll(), waitlistEmail: email.trim() }); }
