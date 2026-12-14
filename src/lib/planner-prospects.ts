"use client";

import { useMemo, useSyncExternalStore } from "react";
import { createPlannerEvent, eventCovers, getPlannerEventById, isEventCancelled, isProspect, updatePlannerEvent, usePlannerEvents, type PlannerEvent } from "./planner-events";
import { refundCreditUse, spendCreditForEvent } from "./planner-credits";
import { addPlannerClient } from "./planner-clients";
import { convertPlannerInquiry, getPlannerInquiries, getPlannerProfile } from "./planner-business";

export type LeadStatus = "enquiry" | "in-talks" | "booked";
export type FeePayment = { id: string; amount: number; date: string; reference: string; invoiceId?: string; creditAllocationId?: string };
export type ProspectDetails = {
  status: LeadStatus; pendingDate: string; clientEmail: string; clientPhone: string;
  fee: number; feePayments: FeePayment[]; foundVia: string; inviteClient: boolean;
  followUp: { title: string; date: string }; closedAt?: string; closeReason?: string;
  convertedAt?: string; enquiryToken?: string;
};
export type LeadDraft = {
  name: string; clientId: string; clientName: string; email: string; phone: string; inviteClient: boolean;
  type: string; otherType: string; status: LeadStatus; pendingDate: string;
  budget: string; fee: string; currency: string; location: string; guests: string; foundVia: string; notes: string;
};
export const leadStatuses: { value: LeadStatus; label: string }[] = [{ value: "enquiry", label: "Enquiry" }, { value: "in-talks", label: "In talks" }, { value: "booked", label: "Booked" }];
export const emptyLeadDraft = (): LeadDraft => ({ name: "", clientId: "", clientName: "", email: "", phone: "", inviteClient: false, type: "Wedding", otherType: "", status: "enquiry", pendingDate: "", budget: "", fee: "", currency: getPlannerProfile().defaultCurrency ?? "NGN", location: "", guests: "", foundVia: "", notes: "" });
export function leadDraftFromEvent(event: PlannerEvent): LeadDraft {
  const known = ["Wedding", "Corporate", "Party"].includes(event.type);
  return { ...emptyLeadDraft(), name: event.name, clientId: event.clientId || "", clientName: event.clientName, email: event.prospect?.clientEmail || "", phone: event.prospect?.clientPhone || "", inviteClient: event.prospect?.inviteClient || false, type: known && event.eventTypeCategory !== "other" ? event.type : "Others", otherType: known && event.eventTypeCategory !== "other" ? "" : event.type, status: event.prospect?.status || "enquiry", pendingDate: event.prospect?.pendingDate || event.date, budget: event.targetBudget || event.budget, fee: event.prospect?.fee ? String(event.prospect.fee) : "", currency: event.currency || "NGN", location: event.location, guests: event.guestCount, notes: event.description, foundVia: event.prospect?.foundVia || "" };
}
export function validateLead(draft: LeadDraft) {
  if (!draft.name.trim()) throw Error("Give this prospect an event name.");
  if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) throw Error("Enter a valid client email.");
  if (draft.inviteClient && !draft.email.trim()) throw Error("Add the client’s email to prepare their invitation.");
  for (const [label, value] of [["budget", draft.budget], ["fee", draft.fee]] as const) if (value && (!Number.isFinite(Number(value)) || Number(value) < 0 || !Number.isSafeInteger(Math.round(Number(value) * 100)))) throw Error(`Enter a valid ${label}.`);
  if (draft.fee && Math.abs(Number(draft.fee) * 100 - Math.round(Number(draft.fee) * 100)) > 0.00001) throw Error("Enter your fee with up to two decimal places.");
  if (draft.guests && (!Number.isSafeInteger(Number(draft.guests)) || Number(draft.guests) < 1)) throw Error("Enter a whole guest count above zero.");
  if (!["NGN", "USD", "GBP", "EUR"].includes(draft.currency)) throw Error("Choose a supported currency.");
}
export function saveProspect(draft: LeadDraft, existingId?: string, sourceInquiryId?: string, newId?: string) {
  validateLead(draft);
  const existing = existingId ? getPlannerEventById(existingId) : undefined;
  if (existingId && (!existing || !isProspect(existing))) throw Error("This prospect is no longer available.");
  if (existing?.prospect?.closedAt) throw Error("Reopen this prospect before making changes.");
  const alreadyPaid = existing?.prospect?.feePayments.reduce((sum, payment) => sum + payment.amount, 0) || 0;
  if (Number(draft.fee) < alreadyPaid) throw Error("Your fee cannot be less than payments already recorded.");
  if ((existing?.plannerInvoices || []).reduce((sum, invoice) => sum + invoice.amount, 0) > Number(draft.fee)) throw Error("Your fee cannot be less than invoices already issued.");
  if (existing && draft.currency !== existing.currency && (alreadyPaid || existing.plannerInvoices?.length)) throw Error("Keep the existing currency while this prospect has invoices or fee payments.");
  let clientId = draft.clientId;
  if (!clientId && draft.clientName.trim().length >= 2) clientId = addPlannerClient(draft.clientName, draft.email).id;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(draft.pendingDate) ? draft.pendingDate : "";
  const prospect: ProspectDetails = { ...existing?.prospect, status: draft.status, pendingDate: draft.pendingDate.trim(), clientEmail: draft.email.trim(), clientPhone: draft.phone.trim(), fee: Number(draft.fee) || 0, feePayments: existing?.prospect?.feePayments || [], foundVia: draft.foundVia, inviteClient: draft.inviteClient, followUp: existing?.prospect?.followUp || { title: "", date: "" } };
  const eventTypeCategory = draft.type === "Others" ? "other" as const : draft.type === "Wedding" ? "wedding" as const : draft.type === "Corporate" ? "corporate" as const : "party" as const;
  const fields = { eventTypeCategory, name: draft.name.trim(), type: draft.type === "Others" ? draft.otherType.trim() || "Other" : draft.type, date, location: draft.location.trim(), city: draft.location.trim(), clientId, clientName: draft.clientName.trim(), guestCount: draft.guests, budget: draft.budget, targetBudget: draft.budget, currency: draft.currency, description: draft.notes.trim(), prospect, stage: "prospect" as const };
  if (existing) {
    updatePlannerEvent(existing.id, current => ({ ...current, ...fields }));
    return getPlannerEventById(existing.id)!;
  }
  const event = createPlannerEvent({ ...fields, sourceInquiryId, startTime: "", endTime: "", timeZone: getPlannerProfile().timeZone ?? "Africa/Lagos", image: eventCovers[draft.type === "Corporate" ? 2 : draft.type === "Party" ? 3 : 1].src }, newId);
  // createPlannerEvent deliberately has no credit side effect; conversion owns credit use.
  return event;
}
export function setLeadStatus(id: string, status: LeadStatus) {
  if (!leadStatuses.some(option => option.value === status)) throw Error("Choose a lead status.");
  updateProspect(id, event => ({ ...event, prospect: { ...event.prospect!, status } }));
}
export function updateProspect(id: string, recipe: (event: PlannerEvent) => PlannerEvent) {
  let found = false;
  updatePlannerEvent(id, event => { found = true; if (!isProspect(event)) throw Error("This prospect has already been converted."); if (event.prospect?.closedAt) throw Error("Reopen this prospect before making changes."); return recipe(event); });
  if (!found) throw Error("This prospect no longer exists.");
}
export function closeProspect(id: string, reason = "") {
  updateProspect(id, event => ({ ...event, prospect: { ...event.prospect!, closedAt: new Date().toISOString(), closeReason: reason.trim() } }));
}
export function reopenProspect(id: string) {
  updatePlannerEvent(id, event => { if (!isProspect(event)) throw Error("This is already an event."); return { ...event, prospect: { ...event.prospect!, closedAt: undefined, closeReason: undefined } }; });
}
export function convertProspect(id: string, date: string, tier: "standard" | "premium" = "standard") {
  const event = getPlannerEventById(id);
  if (!event) throw Error("This prospect no longer exists.");
  if (!isProspect(event)) return event;
  if (tier !== "standard" && tier !== "premium") throw Error("Choose a supported event tier.");
  if (event.prospect?.closedAt) throw Error("Reopen this prospect before converting it.");
  const parsed = new Date(`${date}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw Error("Choose a confirmed event date.");
  const usage = spendCreditForEvent(id, event.name, tier === "premium" ? 2 : 1);
  if (!usage) throw Error(`You need ${tier === "premium" ? 2 : 1} event credits to convert this prospect.`);
  try {
    updateProspect(id, current => ({ ...current, stage: "event", date, tier, prospect: { ...current.prospect!, convertedAt: new Date().toISOString(), status: "booked" } }));
  } catch (problem) { refundCreditUse(usage.id); throw problem; }
  return getPlannerEventById(id)!;
}
export function feeSummary(event: PlannerEvent) {
  const total = event.prospect?.fee || 0;
  const paid = (event.prospect?.feePayments || []).reduce((sum, payment) => sum + payment.amount, 0);
  return { total, paid, balance: Math.max(0, total - paid), percent: total > 0 ? Math.min(100, paid / total * 100) : 0 };
}
export function savePlanningFee(eventId: string, fee: number, totalPaid: number) {
  for (const amount of [fee, totalPaid]) {
    if (!Number.isFinite(amount) || amount < 0 || !Number.isSafeInteger(Math.round(amount * 100)) || Math.abs(amount * 100 - Math.round(amount * 100)) > .001) throw Error("Enter amounts of zero or more with up to two decimal places.");
  }
  if (totalPaid > fee) throw Error("Total paid cannot exceed your agreed fee.");
  let found = false;
  updatePlannerEvent(eventId, event => {
    found = true;
    if (isEventCancelled(event) || event.prospect?.closedAt) throw Error("Reopen this event before editing your fee.");
    const payments = event.prospect?.feePayments || [];
    const invoicePaid = payments.filter(payment => payment.invoiceId).reduce((sum, payment) => sum + payment.amount, 0);
    if (totalPaid + .001 < invoicePaid) throw Error("Total paid includes recorded invoice payments and cannot be lower than those payments.");
    if ((event.plannerInvoices || []).reduce((sum, invoice) => sum + invoice.amount, 0) > fee + .001) throw Error("Your fee cannot be less than invoices already issued.");
    const adjustment = Math.round((totalPaid - feeSummary(event).paid) * 100) / 100;
    const details: ProspectDetails = event.prospect || { status: "booked", pendingDate: event.date, clientEmail: "", clientPhone: "", fee: 0, feePayments: [], foundVia: "", inviteClient: false, followUp: { title: "", date: "" } };
    return { ...event, prospect: { ...details, fee, feePayments: adjustment ? [...payments, { id: crypto.randomUUID(), amount: adjustment, date: new Date().toLocaleDateString("sv-SE", { timeZone: "Africa/Lagos" }), reference: "Planning fee paid adjustment" }] : payments } };
  });
  if (!found) throw Error("This event no longer exists.");
}
export function migrateLegacyLeads() {
  for (const inquiry of getPlannerInquiries().filter(inquiry => inquiry.kind === "lead" && inquiry.status === "open" && !inquiry.convertedEventId)) {
    try {
      const existing = getPlannerEventById(inquiry.id);
      const event = existing || saveProspect({ ...emptyLeadDraft(), name: inquiry.subject, clientName: inquiry.name, email: inquiry.email, phone: inquiry.phone || "", type: ["Wedding", "Corporate", "Party"].includes(inquiry.eventType || "") ? inquiry.eventType! : "Others", otherType: inquiry.eventType || "Other", pendingDate: inquiry.eventDate || "", budget: inquiry.budgetMax ? String(inquiry.budgetMax) : "", fee: inquiry.estimatedValue ? String(inquiry.estimatedValue) : "", currency: inquiry.currency || "NGN", location: inquiry.location || "", guests: inquiry.guestCount ? String(inquiry.guestCount) : "", notes: inquiry.message }, undefined, inquiry.id, inquiry.id);
      if (inquiry.followUpDate && !event.prospect?.followUp.date) updatePlannerEvent(event.id, current => ({ ...current, prospect: { ...current.prospect!, followUp: { title: "Follow up with client", date: inquiry.followUpDate! } } }));
      convertPlannerInquiry(inquiry.id, event.id);
    } catch { /* Preserve the source inquiry if browser storage is unavailable. */ }
  }
}

// Keep the existing Notes prospect-person records intact while also listing event prospects.
export type PlannerProspect = { id: string; name: string; createdAt: string };
const legacyKey = "nxtevnt.planner.prospects.v1", legacyChanged = "nxtevnt:planner-prospects-changed";
const emptyLegacy: readonly PlannerProspect[] = [];
let legacyRaw: string | null | undefined, legacyCache = emptyLegacy;
function readLegacy() {
  let raw: string | null; try { raw = window.localStorage.getItem(legacyKey); } catch { return emptyLegacy; }
  if (raw === legacyRaw) return legacyCache;
  legacyRaw = raw;
  try { const value = JSON.parse(raw || "[]"); legacyCache = Array.isArray(value) ? value.filter((item): item is PlannerProspect => item && typeof item.id === "string" && typeof item.name === "string" && typeof item.createdAt === "string") : emptyLegacy; } catch { legacyCache = emptyLegacy; }
  return legacyCache;
}
function subscribeLegacy(callback: () => void) { window.addEventListener(legacyChanged, callback); window.addEventListener("storage", callback); return () => { window.removeEventListener(legacyChanged, callback); window.removeEventListener("storage", callback); }; }
export function usePlannerProspects() {
  const legacy = useSyncExternalStore(subscribeLegacy, readLegacy, () => emptyLegacy), events = usePlannerEvents();
  return useMemo(() => [...legacy, ...events.filter(event => isProspect(event) && !legacy.some(person => person.id === event.id)).map(event => ({ id: event.id, name: event.name, createdAt: event.createdAt }))], [legacy, events]);
}
export function addPlannerProspect(name: string) {
  const clean = name.trim().replace(/\s+/g, " ");
  if (clean.length < 2 || clean.length > 100) throw Error("Enter a prospect name between 2 and 100 characters.");
  const existing = readLegacy().find(person => person.name.toLowerCase() === clean.toLowerCase());
  if (existing) return existing;
  const person: PlannerProspect = { id: crypto.randomUUID(), name: clean, createdAt: new Date().toISOString() };
  window.localStorage.setItem(legacyKey, JSON.stringify([...readLegacy(), person])); legacyRaw = undefined; window.dispatchEvent(new Event(legacyChanged)); return person;
}
