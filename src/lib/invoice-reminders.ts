"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { EarningsBalanceRow } from "./planner-earnings";
import { validInvoiceDate } from "./invoice-totals";

export type ReminderChannel = "Email" | "WhatsApp";
type ReminderRun = { id: string; scheduledOn: string; dueOn: string; amount: number; channel: ReminderChannel; destination: string };
export type InvoiceReminder = { channel: ReminderChannel; destination: string; enabled: boolean; enabledOn: string; dueOn: string; runs?: ReminderRun[] };
type ReminderMap = Record<string, InvoiceReminder>;
const key = "nxtevnt.planner.invoice-reminders.v1";
const changed = "nxtevnt:invoice-reminders-changed";
function raw() { try { return window.localStorage.getItem(key) || "{}"; } catch { return "{}"; } }
function parse(value: string): ReminderMap { try { return JSON.parse(value) || {}; } catch { return {}; } }
function subscribe(callback: () => void) {
  window.addEventListener(changed, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(changed, callback); window.removeEventListener("storage", callback); };
}
function write(map: ReminderMap) {
  window.localStorage.setItem(key, JSON.stringify(map));
  window.dispatchEvent(new Event(changed));
}
export function useInvoiceReminders() {
  const value = useSyncExternalStore(subscribe, raw, () => "{}");
  return useMemo(() => parse(value), [value]);
}

export function validReminderDestination(channel: ReminderChannel, destination: string) {
  return channel === "Email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destination.trim()) : /^\+?[1-9]\d{7,14}$/.test(destination.replace(/[\s()-]/g, ""));
}
export function reminderDue(row: EarningsBalanceRow, dueOn?: string) {
  if (row.due.length) return row.due;
  return dueOn && validInvoiceDate(dueOn) ? [{ id: "balance", dueOn, amount: row.balance }] : [];
}
function threeDaysBefore(date: string) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - 3);
  return day.toISOString().slice(0, 10);
}
export function saveInvoiceReminder(row: EarningsBalanceRow, value: InvoiceReminder, today: string) {
  if (value.dueOn && !validInvoiceDate(value.dueOn)) throw Error("Enter a valid due date.");
  if (value.enabled && (!row.balance || !reminderDue(row, value.dueOn).some(row => row.dueOn >= today))) throw Error("Add an upcoming due date to switch on reminders.");
  if (value.enabled && !validReminderDestination(value.channel, value.destination)) throw Error("Add valid contact details to switch on reminders.");
  const map = parse(raw()), previous = map[row.id];
  write({ ...map, [row.id]: { ...value, enabledOn: previous?.enabled && previous.channel === value.channel && previous.destination === value.destination && previous.dueOn === value.dueOn ? previous.enabledOn : today, runs: previous?.runs } });
}

/** Prototype outbox. Generate each eligible reminder once and stop when its balance clears. */
export function processInvoiceReminders(rows: readonly EarningsBalanceRow[], today: string) {
  const map = parse(raw());
  const next = { ...map };
  let dirty = false;
  for (const row of rows) {
    const setting = map[row.id];
    if (!setting?.enabled || row.balance <= 0 || !validReminderDestination(setting.channel, setting.destination)) continue;
    const runs = [...(setting.runs || [])];
    const pending = reminderDue(row, setting.dueOn);
    for (const item of pending) {
      if (item.dueOn < today) continue;
      for (const date of today === item.dueOn ? [item.dueOn] : [threeDaysBefore(item.dueOn)]) {
        const id = `${item.id}:${item.dueOn}:${date}`;
        if (date < setting.enabledOn || date > today || runs.some(run => run.id === id)) continue;
        runs.push({ id, scheduledOn: date, dueOn: item.dueOn, amount: item.amount, channel: setting.channel, destination: setting.destination });
      }
    }
    if (runs.length !== (setting.runs?.length ?? 0)) { next[row.id] = { ...setting, runs }; dirty = true; }
  }
  if (dirty) write(next);
}
export function reminderDraftUrl(channel: ReminderChannel, destination: string, subject: string, body: string) {
  return channel === "Email"
    ? `mailto:${encodeURIComponent(destination)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    : `https://wa.me/${destination.replace(/\D/g, "")}?text=${encodeURIComponent(body)}`;
}
