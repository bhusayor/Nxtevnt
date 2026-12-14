"use client";

import { useMemo, useSyncExternalStore } from "react";
import { getPlannerEventById, updatePlannerEvent, type PlannerEvent } from "./planner-events";
import { feeSummary, type FeePayment } from "./planner-prospects";
import { invoiceInstallments, invoiceMoneyValue, invoiceTotals, validInvoiceDate, type InvoiceLine, type InvoiceInstallment } from "./invoice-totals";

export type InvoiceRecipient = { clientId?: string; name: string; email?: string; phone?: string };
type InvoiceContent = { number: string; title: string; amount: number; currency: string; issuedOn: string; dueOn: string; billTo?: InvoiceRecipient; lines?: InvoiceLine[]; discountRate?: number; vatRate?: number; installments?: InvoiceInstallment[] };
export type InvoiceRevision = InvoiceContent & { savedAt: string };
export type PlannerInvoice = InvoiceContent & { id: string; createdAt: string; sharedToken?: string; sentAt?: string; sourceInquiryId?: string; revisions?: InvoiceRevision[]; payments?: FeePayment[] };

const storageKey = "nxtevnt.planner.standalone-invoices.v1";
const changed = "nxtevnt:standalone-invoices-changed";
function rawInvoices() {
  try { return window.localStorage.getItem(storageKey) || "[]"; }
  catch { return "[]"; }
}
function parseInvoices(raw: string): PlannerInvoice[] {
  try { const result = JSON.parse(raw); return Array.isArray(result) ? result : []; }
  catch { return []; }
}
function subscribe(callback: () => void) {
  window.addEventListener(changed, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(changed, callback); window.removeEventListener("storage", callback); };
}
export function useStandaloneInvoices() {
  const raw = useSyncExternalStore(subscribe, rawInvoices, () => "[]");
  return useMemo(() => parseInvoices(raw), [raw]);
}
function updateStandalone(recipe: (invoices: PlannerInvoice[]) => PlannerInvoice[]) {
  const next = recipe(parseInvoices(rawInvoices()));
  window.localStorage.setItem(storageKey, JSON.stringify(next));
  window.dispatchEvent(new Event(changed));
}

export function invoiceRecipient(event: PlannerEvent | undefined, invoice: PlannerInvoice): InvoiceRecipient {
  return invoice.billTo ?? { clientId: event?.clientId, name: event?.clientName || "", email: event?.prospect?.clientEmail, phone: event?.prospect?.clientPhone };
}
export function invoiceLines(invoice: PlannerInvoice): InvoiceLine[] {
  return invoice.lines ?? [{ id: "original", description: invoice.title, quantity: 1, unitPrice: invoice.amount }];
}
export function invoicePayments(event: PlannerEvent | undefined, invoice: PlannerInvoice) {
  return event ? (event.prospect?.feePayments || []).filter(payment => payment.invoiceId === invoice.id) : invoice.payments ?? [];
}
export function invoicePaid(event: PlannerEvent | undefined, invoice: PlannerInvoice) {
  return invoicePayments(event, invoice).reduce((sum, payment) => sum + Math.round(payment.amount * 100), 0) / 100;
}
export function nextInvoicePayment(event: PlannerEvent | undefined, invoice: PlannerInvoice) {
  return invoiceInstallments(invoice, invoicePaid(event, invoice)).find(row => row.balance > 0);
}
export function unassignedFeeCredit(event?: PlannerEvent) { return Math.max(0, (event?.prospect?.feePayments || []).filter(payment => !payment.invoiceId).reduce((sum, payment) => sum + payment.amount, 0)); }
export function applyFeeCredit(eventId: string, invoiceId: string, amount: number, allocationId: string) {
  let found = false;
  updatePlannerEvent(eventId, event => {
    found = true;
    if (event.prospect?.feePayments.some(payment => payment.creditAllocationId === allocationId)) return event;
    const invoice = event.plannerInvoices?.find(invoice => invoice.id === invoiceId);
    if (!invoice || !allocationId || !invoiceMoneyValue(amount) || amount <= 0 || amount > unassignedFeeCredit(event) + .001 || amount > invoice.amount - invoicePaid(event, invoice) + .001) throw Error("Apply no more than the received fee credit or this invoice’s balance.");
    let left = Math.round(amount * 100);
    const feePayments = (event.prospect?.feePayments || []).flatMap(payment => {
      if (payment.invoiceId || payment.amount <= 0 || left <= 0) return [payment];
      const cents = Math.round(payment.amount * 100), use = Math.min(cents, left); left -= use;
      const applied = { ...payment, id: use === cents ? payment.id : crypto.randomUUID(), amount: use / 100, invoiceId, creditAllocationId: allocationId };
      return use === cents ? [applied] : [{ ...payment, amount: (cents - use) / 100 }, applied];
    });
    return { ...event, prospect: { ...event.prospect!, feePayments } };
  });
  if (!found) throw Error("This event is no longer available.");
}

export function invoiceExceedsFee(event: PlannerEvent, invoice: PlannerInvoice) {
  const subtotal = (event.plannerInvoices ?? []).filter(entry => entry.id !== invoice.id).reduce((sum, entry) => sum + Math.round(entry.amount * 100), 0);
  return subtotal + Math.round(invoice.amount * 100) > Math.round(feeSummary(event).total * 100);
}
function invoiceContent(invoice: PlannerInvoice): InvoiceContent {
  const { number, title, amount, currency, issuedOn, dueOn, billTo, lines, discountRate, vatRate, installments } = invoice;
  return { number, title, amount, currency, issuedOn, dueOn, billTo, lines, discountRate, vatRate, installments };
}

export function validatePlannerInvoice(invoice: PlannerInvoice, event?: PlannerEvent) {
  if (!invoice.number.trim() || !invoice.title.trim()) throw Error("Enter an invoice title and number.");
  const recipient = invoiceRecipient(event, invoice);
  if ((!event || invoice.billTo) && !recipient.name.trim()) throw Error("Choose a client or enter a billing name.");
  if (invoice.billTo?.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invoice.billTo.email.trim())) throw Error("Enter a valid billing email address.");
  if (!/^[A-Z]{3}$/.test(invoice.currency)) throw Error("Choose an invoice currency.");
  if (!validInvoiceDate(invoice.issuedOn) || invoice.dueOn && (!validInvoiceDate(invoice.dueOn) || invoice.dueOn < invoice.issuedOn)) throw Error("Choose an issue date and a due date on or after it.");
  if (invoice.lines && (!invoice.lines.length || invoice.lines.some(line => !line.description.trim() || !invoiceMoneyValue(line.quantity) || line.quantity <= 0 || !invoiceMoneyValue(line.unitPrice)))) {
    throw Error("Add a description, positive quantity and valid unit price to each line.");
  }
  for (const rate of [invoice.discountRate ?? 0, invoice.vatRate ?? 0]) {
    if (!invoiceMoneyValue(rate) || rate > 100) throw Error("Enter discount and VAT percentages from 0 to 100.");
  }
  const amount = invoice.lines ? invoiceTotals(invoice.lines, invoice.discountRate, invoice.vatRate).total : invoice.amount;
  if (!invoiceMoneyValue(amount) || amount <= 0) throw Error("Add an invoice amount above zero with up to two decimal places.");
  const schedule = invoice.installments ?? [];
  if (schedule.length && (schedule.some(line => !validInvoiceDate(line.dueOn) || line.dueOn < invoice.issuedOn || !invoiceMoneyValue(line.percentage) || line.percentage <= 0)
    || schedule.reduce((sum, line) => sum + Math.round(line.percentage * 100), 0) !== 10000)) {
    throw Error("Set each instalment’s date on or after issue and make the percentages add up to 100%.");
  }
  const billTo = invoice.billTo && { ...invoice.billTo, name: recipient.name.trim(), email: recipient.email?.trim(), phone: recipient.phone?.trim() };
  return { ...invoice, billTo, amount, number: invoice.number.trim(), title: invoice.title.trim() };
}

export function savePlannerInvoice(eventId: string | undefined, invoice: PlannerInvoice) {
  function upsert(records: PlannerInvoice[], event?: PlannerEvent) {
    if (event?.prospect?.closedAt || event?.cancelledAt) throw Error("Reopen this plan before saving an invoice.");
    if (event && invoice.currency !== (event.planningFeeCurrency || event.currency || "NGN")) throw Error("Use the planning fee currency for invoices linked to this event.");
    const valid = validatePlannerInvoice(invoice, event);
    const current = records.find(entry => entry.id === valid.id);
    if (!current) return [...records, valid];
    if (Math.round(valid.amount * 100) < Math.round(invoicePaid(event, current) * 100)) throw Error("The invoice cannot be less than payments already recorded.");
    const previous = invoiceContent(current);
    const revisions = JSON.stringify(previous) !== JSON.stringify(invoiceContent(valid)) ? [...(current.revisions || []), { ...previous, savedAt: new Date().toISOString() }] : current.revisions;
    const next = { ...valid, sharedToken: current.sharedToken || valid.sharedToken, sentAt: current.sentAt || valid.sentAt, createdAt: current.createdAt, payments: current.payments, revisions };
    return records.map(entry => entry.id === valid.id ? next : entry);
  }
  if (!eventId) { updateStandalone(records => upsert(records)); return; }
  let found = false;
  updatePlannerEvent(eventId, event => { found = true; return { ...event, plannerInvoices: upsert(event.plannerInvoices ?? [], event) }; });
  if (!found) throw Error("This plan is no longer available.");
}

export function recordFeePayment(eventId: string | undefined, invoiceId: string, amount: number, date: string, reference: string, id = crypto.randomUUID()) {
  function newPayment(invoice: PlannerInvoice, event?: PlannerEvent): FeePayment {
    if (!invoiceMoneyValue(amount) || amount <= 0 || amount > invoice.amount - invoicePaid(event, invoice) + .001) throw Error("Enter a payment above zero, no more than the invoice balance, with up to two decimal places.");
    if (!validInvoiceDate(date) || date > new Date().toLocaleDateString("sv-SE", { timeZone: event?.timeZone || "Africa/Lagos" })) throw Error("Choose a payment date.");
    return { id, invoiceId, amount, date, reference: reference.trim() };
  }
  if (!eventId) {
    updateStandalone(records => {
      const invoice = records.find(entry => entry.id === invoiceId);
      if (!invoice) throw Error("This invoice is no longer available.");
      if (invoice.payments?.some(payment => payment.id === id)) return records;
      const payment = newPayment(invoice);
      return records.map(entry => entry.id === invoiceId ? { ...entry, payments: [...(entry.payments ?? []), payment] } : entry);
    });
    return;
  }
  let found = false;
  updatePlannerEvent(eventId, event => {
    found = true;
    if (event.prospect?.feePayments.some(payment => payment.id === id)) return event;
    const invoice = event.plannerInvoices?.find(entry => entry.id === invoiceId);
    if (!invoice) throw Error("This invoice is no longer available.");
    const details = event.prospect ?? { status: "booked" as const, pendingDate: event.date, clientEmail: "", clientPhone: "", fee: 0, feePayments: [], foundVia: "", inviteClient: false, followUp: { title: "", date: "" } };
    return { ...event, prospect: { ...details, feePayments: [...details.feePayments, newPayment(invoice, event)] } };
  });
  if (!found) throw Error("This plan is no longer available.");
}
export function sharePlannerInvoice(eventId: string | undefined, invoiceId: string) {
  const invoice = (eventId ? getPlannerEventById(eventId)?.plannerInvoices ?? [] : parseInvoices(rawInvoices())).find(entry => entry.id === invoiceId);
  if (!invoice) throw Error("This invoice is no longer available.");
  const token = invoice.sharedToken || crypto.randomUUID();
  savePlannerInvoice(eventId, { ...invoice, sharedToken: token, sentAt: invoice.sentAt || new Date().toISOString() });
  return token;
}

export function duplicateInvoiceDraft(event: PlannerEvent | undefined, invoice: PlannerInvoice): PlannerInvoice {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: event?.timeZone || "Africa/Lagos" });
  // Copy the terms. Clear deadlines so a new recipient never inherits past due dates.
  return { ...invoiceContent(invoice), id: crypto.randomUUID(), number: `INV-${Date.now().toString().slice(-6)}`, issuedOn: today, dueOn: "", installments: undefined, createdAt: new Date().toISOString() };
}
