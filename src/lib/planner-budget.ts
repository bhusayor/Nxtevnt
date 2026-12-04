"use client";

import { useSyncExternalStore } from "react";
import { getPlannerEventById, updatePlannerEvent, type PlannerEvent } from "@/lib/planner-events";
import { vendorBookingChange, type VendorBookingDraft } from "./vendor-event-booking";
import type { SavedVendor } from "./planner-business-workspace";
import type { PricedAs } from "@/lib/budget-pricing";
import type { ProposalGroup } from "@/lib/budget-proposals";

export type PaymentStatus = "unpaid" | "upcoming" | "partially-paid" | "paid" | "overdue" | "cancelled";
// Retain the two legacy values when reading older budgets and spreadsheets.
export type BudgetStatus = PaymentStatus | "not-started" | "quoted";
export type VendorStatus = "not-sourced" | "sourcing" | "booked";
export type BudgetPayment = { id: string; amount: number; date: string; method: "bank-transfer" | "cash" | "card" | "other"; reference: string; note: string; createdAt: string; receipt?: BudgetAttachment };
export type BudgetInstallment = { id: string; percentage: number; dueDate: string };
export type BudgetAttachment = { id: string; name: string; type: string; size: number; category?: "document" | "invoice"; sourceUrl?: string };
export type BudgetGroup = { id: string; name: string; eventId: string | null; currency: string; createdAt: string };
export type BudgetItem = {
  id: string;
  sourceVendorReplyId?: string;
  sourceVendorBookingId?: string;
  quoteService?: string;
  groupId: string;
  eventId: string | null;
  name: string;
  vendor: string;
  vendorContact?: { name: string; phone: string; whatsapp: string; email: string };
  vendorStatus: VendorStatus;
  currency: string;
  budgeted: number;
  pricedAs?: PricedAs;
  quantity?: number;
  unitPrice?: number;
  invoiced: number;
  paid: number;
  paymentDate: string;
  notes: string;
  status: BudgetStatus;
  installments: BudgetInstallment[];
  attachments: BudgetAttachment[];
  payments?: BudgetPayment[];
  createdAt: string;
};
export type BudgetCurrencyMode = "convert" | "clear" | "fresh";
export type BudgetCurrencySnapshot = { id: string; eventId: string; from: string; to: string; mode: BudgetCurrencyMode; rate?: number; createdAt: string; event: PlannerEvent; groups: BudgetGroup[]; items: BudgetItem[] };
export type BudgetStore = { groups: BudgetGroup[]; items: BudgetItem[]; deletedLegacyIds: string[]; currencyHistory?: BudgetCurrencySnapshot[] };

export const budgetGroupNames = [
  "Venue & Rentals", "Catering & Drinks", "Decor & Styling", "Music & Entertainment",
  "Photography & Video", "Attire & Beauty", "Logistics & Transport", "Stationery & Printing",
  "Security", "Accommodation", "Planning & Support", "Miscellaneous",
] as const;

export const currencies = [
  { code: "NGN", label: "NGN — Nigerian Naira" },
  { code: "USD", label: "USD — US Dollar" },
  { code: "GBP", label: "GBP — British Pound" },
  { code: "EUR", label: "EUR — Euro" },
] as const;

export const budgetStatuses: { value: PaymentStatus; label: string }[] = [
  { value: "unpaid", label: "Unpaid" },
  { value: "upcoming", label: "Payment due" }, { value: "partially-paid", label: "Partially paid" },
  { value: "paid", label: "Paid" }, { value: "overdue", label: "Overdue" },
];
export const vendorStatuses: { value: VendorStatus; label: string }[] = [
  { value: "not-sourced", label: "Not sourced" }, { value: "sourcing", label: "Sourcing" }, { value: "booked", label: "Booked" },
];

function normalizeItem(item: BudgetItem, currency: string): BudgetItem {
  const oldStatus = item.status as string;
  return {
    ...item,
    status: oldStatus === "sourcing" || oldStatus === "booked" ? "not-started" : item.status,
    vendorStatus: item.vendorStatus ?? (!item.vendor ? "not-sourced" : oldStatus === "sourcing" ? "sourcing" : ["booked", "upcoming", "partially-paid", "paid", "overdue"].includes(oldStatus) ? "booked" : "not-sourced"),
    currency: item.currency ?? currency,
    installments: Array.isArray(item.installments) ? item.installments : [],
    attachments: Array.isArray(item.attachments) ? item.attachments : [],
    payments: Array.isArray(item.payments) ? item.payments : [],
  };
}

const storageKey = "nxtevnt.planner.budget.v1";
const changedEvent = "nxtevnt:planner-budget-changed";
const empty: BudgetStore = { groups: [], items: [], deletedLegacyIds: [] };
let cachedRaw: string | null | undefined;
let cached: BudgetStore = empty;

function readStore(): BudgetStore {
  if (typeof window === "undefined") return empty;
  let raw: string | null;
  try { raw = window.localStorage.getItem(storageKey); } catch { return empty; }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object" && "groups" in parsed && "items" in parsed && Array.isArray(parsed.groups) && Array.isArray(parsed.items)) {
      const groups = parsed.groups as BudgetGroup[];
      const groupCurrencies = new Map(groups.map((group) => [group.id, group.currency]));
      cached = {
        groups,
        items: (parsed.items as BudgetItem[]).map(item => normalizeItem(item, groupCurrencies.get(item.groupId) ?? "NGN")),
        deletedLegacyIds: "deletedLegacyIds" in parsed && Array.isArray(parsed.deletedLegacyIds) ? parsed.deletedLegacyIds as string[] : [],
      };
      if ("currencyHistory" in parsed && Array.isArray(parsed.currencyHistory)) {
        cached.currencyHistory = parsed.currencyHistory as BudgetCurrencySnapshot[];
      }
    } else cached = empty;
  } catch { cached = empty; }
  return cached;
}

function subscribe(callback: () => void) {
  window.addEventListener(changedEvent, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(changedEvent, callback); window.removeEventListener("storage", callback); };
}

function writeStore(store: BudgetStore) {
  window.localStorage.setItem(storageKey, JSON.stringify(store));
  cachedRaw = undefined;
  window.dispatchEvent(new Event(changedEvent));
}

export function useBudgetStore() {
  return useSyncExternalStore(subscribe, readStore, () => empty);
}

export function getEventBudgetContext(event: PlannerEvent) {
  return budgetContext([event], readStore(), event.id, event.currency || "NGN");
}

export function budgetItemsForEvent(eventId: string) {
  return readStore().items.filter((item) => item.eventId === eventId);
}

export function addBudgetGroups(groups: BudgetGroup[]) {
  const current = readStore();
  writeStore({ ...current, groups: [...current.groups, ...groups] });
}

export function upsertBudgetItem(item: BudgetItem) {
  const current = readStore();
  writeStore({ ...current, items: current.items.some((entry) => entry.id === item.id) ? current.items.map((entry) => entry.id === item.id ? item : entry) : [...current.items, item] });
}

/** Reprice estimates only. Invoice, paid balance, receipts and schedules are untouched. */
export function repriceBudgetGuestItems(eventId: string, guestCount: number) {
  if (!Number.isSafeInteger(guestCount) || guestCount <= 0) throw new Error("Set a whole-number guest count above zero before updating per-guest amounts.");
  const before = readStore();
  const items = before.items.map((item) => {
    if (item.eventId !== eventId || item.pricedAs !== "per-guest" || item.status === "cancelled") return item;
    const unitPrice = item.unitPrice ?? (item.quantity && item.quantity > 0 ? item.budgeted / item.quantity : NaN);
    const budgeted = Math.round(unitPrice * guestCount * 100) / 100;
    if (!Number.isFinite(unitPrice) || unitPrice < 0 || !Number.isSafeInteger(Math.round(budgeted * 100))) throw new Error(`Check the per-guest price for ${item.name} before updating the guest count.`);
    return { ...item, quantity: guestCount, unitPrice, budgeted };
  });
  if (items.every((item, index) => item === before.items[index])) return () => {};
  writeStore({ ...before, items });
  return () => writeStore(before);
}

function updateCurrentBudgetItem(item: BudgetItem, update: (current: BudgetItem) => BudgetItem) {
  const store = readStore();
  const saved = store.items.find((entry) => entry.id === item.id);
  if (!saved && (!item.id.startsWith("legacy:") || store.deletedLegacyIds.includes(item.id))) throw new Error("This budget item no longer exists. Refresh the budget and try again.");
  const next = update(saved ?? item);
  writeStore({ ...store, items: saved ? store.items.map((entry) => entry.id === next.id ? next : entry) : [...store.items, next] });
  return next;
}

export function setBudgetBookingStatus(item: BudgetItem, status: VendorStatus) {
  if (!vendorStatuses.some((entry) => entry.value === status)) throw new Error("Choose a valid booking status.");
  return updateCurrentBudgetItem(item, (current) => ({ ...current, vendorStatus: status }));
}

export function recordBudgetPayment(item: BudgetItem, payment: BudgetPayment) {
  return updateCurrentBudgetItem(item, (current) => {
    if (current.payments?.some((entry) => entry.id === payment.id)) return current;
    if (current.status === "cancelled") throw new Error("This item is cancelled. Edit the item before logging a payment.");
    if (!Number.isFinite(payment.amount) || payment.amount <= 0 || Math.abs(payment.amount * 100 - Math.round(payment.amount * 100)) > 0.001) throw new Error("Enter a payment amount greater than zero, with up to two decimal places.");
    if (payment.amount > itemBalance(current) + 0.001) throw new Error("This payment is more than the balance left. Check the amount or update the item’s budget or invoice first.");
    const date = new Date(`${payment.date}T12:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(payment.date) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== payment.date || payment.date > budgetToday()) throw new Error("Choose a valid payment date today or earlier.");
    if (!["bank-transfer", "cash", "card", "other"].includes(payment.method) || payment.reference.length > 120 || payment.note.length > 500) throw new Error("Check the payment method, reference and note before saving.");
    if (payment.receipt && (!payment.receipt.id || !payment.receipt.name || payment.receipt.name.length > 255 || !["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(payment.receipt.type) || payment.receipt.size <= 0 || payment.receipt.size > 15 * 1024 * 1024)) throw new Error("Choose a PDF or image receipt up to 15 MB.");
    const next = { ...current, paid: Math.round((current.paid + payment.amount) * 100) / 100, payments: [...(current.payments ?? []), { ...payment, reference: payment.reference.trim(), note: payment.note.trim() }] };
    return { ...next, status: paymentStatus(next) };
  });
}

export function deleteBudgetItem(id: string) {
  const current = readStore();
  writeStore({ ...current, items: current.items.filter((item) => item.id !== id), deletedLegacyIds: id.startsWith("legacy:") ? [...current.deletedLegacyIds, id] : current.deletedLegacyIds });
}

export function deleteBudgetForEvent(eventId: string) {
  const current = readStore();
  const groupIds = new Set(current.groups.filter((group) => group.eventId === eventId).map((group) => group.id));
  writeStore({
    ...current,
    groups: current.groups.filter((group) => group.eventId !== eventId),
    items: current.items.filter((item) => item.eventId !== eventId && !groupIds.has(item.groupId)),
  });
}

export function importBudgetData(groups: BudgetGroup[], items: BudgetItem[]) {
  const current = readStore();
  const upserts = new Map(current.items.map((item) => [item.id, item]));
  for (const item of items) upserts.set(item.id, item);
  writeStore({ ...current, groups: [...current.groups, ...groups], items: [...upserts.values()] });
}

/** Update one item without allowing stale quote confirmations or undo to overwrite a newer edit. */
export function saveQuoteBudgetItem(event: PlannerEvent, expected: BudgetItem | undefined, next: BudgetItem, addedGroups: BudgetGroup[] = []) {
  const current = readStore();
  const live = budgetContext([event], current, event.id, event.currency || "NGN").items.find(item => item.id === next.id);
  if (JSON.stringify(live) !== JSON.stringify(expected) || current.groups.some(group => addedGroups.some(added => added.id === group.id))) {
    throw Error("This budget item changed. Review the latest details first.");
  }
  const original = current.items.find(item => item.id === next.id);
  const items = original ? current.items.map(item => item.id === next.id ? next : item) : [...current.items, next];
  writeStore({ ...current, groups: [...current.groups, ...addedGroups], items });
  const snapshot = readStore().items.find(item => item.id === next.id);
  return (verifyOnly = false) => {
    const latest = readStore();
    if (JSON.stringify(latest.items.find(item => item.id === next.id)) !== JSON.stringify(snapshot)) throw Error("This budget item has changed since booking.");
    if (verifyOnly) return;
    const items = latest.items.flatMap(item => item.id === next.id ? original ? [original] : [] : [item]);
    const groups = latest.groups.filter(group => !addedGroups.some(added => added.id === group.id && JSON.stringify(added) === JSON.stringify(group))
      || items.some(item => item.groupId === group.id));
    writeStore({ ...latest, groups, items });
  };
}

/** Apply a deliberate event-wide change, retaining the original budget and payment evidence. */
export function changeEventBudgetCurrency(eventId: string, from: string, to: string, mode: BudgetCurrencyMode, rate?: number) {
  const event = getPlannerEventById(eventId);
  if (!event || (event.currency || "NGN") !== from) throw Error("The event currency changed. Close this window and try again.");
  if (event.cancelledAt) throw Error("Reopen this event before changing its currency.");
  if (!currencies.some(currency => currency.code === to) || to === from || !["convert", "clear", "fresh"].includes(mode)) throw Error("Choose a new currency and how to handle this budget.");
  if (mode === "convert" && (!rate || !Number.isFinite(rate) || rate <= 0)) throw Error("Enter a conversion rate above zero.");
  const before = readStore();
  const savedGroups = before.groups.filter(group => group.eventId === eventId);
  const groupIds = new Set(savedGroups.map(group => group.id));
  const groups = [...savedGroups, ...legacyBudgetGroups([event]).filter(group => !groupIds.has(group.id))];
  const items = [...before.items.filter(item => item.eventId === eventId || groupIds.has(item.groupId)), ...legacyBudgetItems([event], before)];
  if (mode === "convert" && [...groups, ...items].some(entry => entry.currency !== from)) throw Error("This older budget contains more than one currency. Keep the items and clear the amounts, or start fresh, so a single rate is not applied to different currencies.");
  function convert(value: number) {
    const result = Math.round(value * rate! * 100) / 100;
    if (!Number.isFinite(result) || !Number.isSafeInteger(Math.round(result * 100))) throw Error("This rate creates an amount that is too large. Check the rate and try again.");
    return result;
  }
  const nextItems = mode === "fresh" ? [] : items.map(item => ({ ...item, currency: to,
    budgeted: mode === "convert" ? convert(item.budgeted) : 0,
    invoiced: mode === "convert" ? convert(item.invoiced) : 0,
    paid: mode === "convert" ? convert(item.paid) : 0,
    unitPrice: item.unitPrice === undefined ? undefined : mode === "convert" ? convert(item.unitPrice) : 0,
    payments: mode === "convert" ? (item.payments || []).map(payment => ({ ...payment, amount: convert(payment.amount) })) : [],
    installments: mode === "convert" ? item.installments : [], paymentDate: mode === "convert" ? item.paymentDate : "",
    status: mode === "convert" ? item.status : item.status === "cancelled" ? "cancelled" as const : "unpaid" as const,
  }));
  const nextEvent = { ...event, currency: to, planningFeeCurrency: event.planningFeeCurrency || (event.prospect?.fee || event.prospect?.feePayments?.length || event.plannerInvoices?.length ? from : to),
    budget: mode === "convert" && event.budget ? String(convert(Number(event.budget))) : "",
    targetBudget: mode === "convert" && event.targetBudget ? String(convert(Number(event.targetBudget))) : "",
    sections: { ...event.sections, expenses: [] },
    // Legacy proposals inherit the event currency. Materialise them before changing it.
    budgetProposals: event.budgetProposals?.map(proposal => ({ ...proposal, currency: proposal.currency || from })) || (event.sections.proposal?.length ? [{ id: `legacy-proposal:${event.id}`, name: "Original proposal", currency: from, description: "Your previously saved proposal items.", status: "draft" as const, createdAt: event.createdAt, updatedAt: event.createdAt, groups: [{ id: `legacy-proposal-group:${event.id}`, name: "Miscellaneous", items: event.sections.proposal.map(item => ({ id: item.id, name: item.title, description: item.detail, vendor: "", quantity: 1, unitPrice: item.amount || 0 })) }] }] : []),
  };
  const snapshot: BudgetCurrencySnapshot = { id: crypto.randomUUID(), eventId, from, to, mode, rate: mode === "convert" ? rate : undefined, createdAt: new Date().toISOString(), event, groups, items };
  const next = { ...before, groups: [...before.groups.filter(group => group.eventId !== eventId), ...(mode === "fresh" ? [] : groups.map(group => ({ ...group, currency: to })))], items: [...before.items.filter(item => item.eventId !== eventId && !groupIds.has(item.groupId)), ...nextItems], currencyHistory: [...(before.currencyHistory || []), snapshot] };
  writeStore(next);
  try { let found = false; updatePlannerEvent(eventId, current => { if ((current.currency || "NGN") !== from) throw Error("The event currency changed. Try again."); found = true; return nextEvent; }); if (!found) throw Error("This event no longer exists."); }
  catch (problem) { writeStore(before); throw problem; }
  return snapshot;
}

/** Replace planning estimates while keeping invoiced or paid records out of destructive changes. */
export function replaceEventBudgetWithProposal(eventId: string, currency: string, proposalGroups: ProposalGroup[]) {
  if (!proposalGroups.some((group) => group.items.length)) throw new Error("Add priced items to this proposal before using it as the live budget.");
  const before = readStore();
  const oldGroups = before.groups.filter((group) => group.eventId === eventId && group.currency === currency);
  const oldIds = new Set(oldGroups.map((group) => group.id));
  const oldItems = before.items.filter((item) => item.eventId === eventId && item.currency === currency);
  if (oldItems.some((item) => item.invoiced > 0 || item.paid > 0 || item.payments?.length || item.attachments.length)) throw new Error("This budget has invoices, payments or attachments. Keep those records and review the proposal before replacing the live budget.");
  const now = new Date().toISOString();
  const groups: BudgetGroup[] = [];
  const items: BudgetItem[] = [];
  for (const proposalGroup of proposalGroups) {
    const groupId = crypto.randomUUID();
    groups.push({ id: groupId, eventId, currency, name: proposalGroup.name, createdAt: now });
    for (const line of proposalGroup.items) {
      const pricedAs = line.pricedAs ?? "flat-fee";
      const quantity = pricedAs === "flat-fee" ? 1 : line.quantity;
      items.push({ id: crypto.randomUUID(), groupId, eventId, currency, name: line.name, vendor: line.vendor, vendorStatus: line.vendor ? "sourcing" : "not-sourced", pricedAs, quantity, unitPrice: line.unitPrice, budgeted: Math.round(quantity * line.unitPrice * 100) / 100, invoiced: 0, paid: 0, paymentDate: "", notes: line.description || "", status: "unpaid", installments: [], attachments: [], payments: [], createdAt: now });
    }
  }
  writeStore({ ...before, groups: [...before.groups.filter((group) => !oldIds.has(group.id)), ...groups], items: [...before.items.filter((item) => !oldIds.has(item.groupId) && !(item.eventId === eventId && item.currency === currency)), ...items] });
  return () => writeStore(before);
}

export function legacyBudgetGroups(events: readonly PlannerEvent[]): BudgetGroup[] {
  return events.filter((event) => event.sections.expenses.length > 0).map((event) => ({ id: `legacy:${event.id}:group`, name: "Miscellaneous", eventId: event.id, currency: "NGN", createdAt: event.createdAt }));
}

export function legacyBudgetItems(events: readonly PlannerEvent[], store: BudgetStore): BudgetItem[] {
  const savedIds = new Set(store.items.map((item) => item.id));
  const deletedIds = new Set(store.deletedLegacyIds);
  return events.flatMap((event) => event.sections.expenses.map((expense) => {
    const id = `legacy:${event.id}:${expense.id}`;
    return { id, groupId: `legacy:${event.id}:group`, eventId: event.id, name: expense.title, vendor: "", vendorStatus: "not-sourced" as const, currency: "NGN", budgeted: expense.amount ?? 0, invoiced: 0, paid: 0, paymentDate: "", notes: expense.detail ?? "", status: "not-started" as const, installments: [], attachments: [], createdAt: event.createdAt };
  }).filter((item) => !savedIds.has(item.id) && !deletedIds.has(item.id)));
}

export function budgetContext(events: readonly PlannerEvent[], store: BudgetStore, eventId: string | null, currency: string) {
  const groups = [...store.groups, ...legacyBudgetGroups(events)].filter((group) => group.currency === currency && (eventId === null || group.eventId === eventId));
  const groupIds = new Set(groups.map((group) => group.id));
  const items = [...store.items, ...legacyBudgetItems(events, store)].filter((item) => groupIds.has(item.groupId));
  return { groups, items };
}

export function isBooked(item: BudgetItem) { return item.vendorStatus === "booked"; }

export function formatBudgetMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
}

export function itemBalance(item: BudgetItem) {
  return Math.max(0, Math.max(item.budgeted, item.invoiced) - item.paid);
}

export function budgetToday() { return new Date().toLocaleDateString("sv-SE", { timeZone: "Africa/Lagos" }); }

export function paymentStatus(item: Pick<BudgetItem, "budgeted" | "invoiced" | "paid" | "status" | "installments" | "paymentDate">, today = budgetToday()): PaymentStatus {
  if (item.status === "cancelled") return "cancelled";
  const balance = Math.max(item.budgeted, item.invoiced) - item.paid;
  if (item.paid > 0 && balance < 0.005) return "paid";
  const scheduled = installmentPayments(item).filter((entry) => entry.due > 0.005);
  const dueDates = scheduled.length ? scheduled.map((entry) => entry.dueDate) : item.installments.length ? [] : item.paymentDate ? [item.paymentDate] : [];
  if (balance > 0.005 && dueDates.some((date) => date < today)) return "overdue";
  const nextWeek = new Date(`${today}T12:00:00Z`); nextWeek.setUTCDate(nextWeek.getUTCDate() + 7);
  if (balance > 0.005 && dueDates.some((date) => date >= today && date <= nextWeek.toISOString().slice(0, 10))) return "upcoming";
  if (item.paid > 0) return "partially-paid";
  return "unpaid";
}

export function installmentPayments(item: Pick<BudgetItem, "paid" | "budgeted" | "installments">) {
  let allocated = item.paid;
  return item.installments
    .filter((installment) => installment.percentage > 0 && installment.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((installment) => {
      const amount = item.budgeted * installment.percentage / 100;
      const paid = Math.min(amount, Math.max(0, allocated));
      allocated -= paid;
      return { ...installment, amount, due: Math.max(0, amount - paid) };
    });
}

export function budgetDuplicateKey(item: Pick<BudgetItem, "eventId" | "name" | "vendor">, groupName: string) {
  return [item.eventId ?? "general", groupName, item.name, item.vendor].map((value) => value.trim().toLowerCase().replace(/\s+/g, " ")).join("|");
}

/** Record an agreed vendor booking with one budget-store write. Existing receipts are preserved. */
export function recordVendorBooking(vendor: SavedVendor, draft: VendorBookingDraft) {
  const event = getPlannerEventById(draft.eventId);
  if (!event) throw Error("This event is no longer available.");
  const current = readStore(), change = vendorBookingChange(vendor, draft, event, current, budgetToday());
  if (change.store !== current) writeStore(change.store);
  return change.item;
}
