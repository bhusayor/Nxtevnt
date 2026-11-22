"use client";

import { getPlannerEventById, updatePlannerEvent, type PlannerEvent } from "./planner-events";
import { feeSummary } from "./planner-prospects";

export type InvoiceRevision = { number: string; title: string; amount: number; currency: string; issuedOn: string; dueOn: string; savedAt: string };
export type PlannerInvoice = { id: string; number: string; title: string; amount: number; currency: string; issuedOn: string; dueOn: string; createdAt: string; sharedToken?: string; sentAt?: string; sourceInquiryId?: string; revisions?: InvoiceRevision[] };
export function invoicePaid(event: PlannerEvent, invoice: PlannerInvoice) { return (event.prospect?.feePayments || []).filter(payment => payment.invoiceId === invoice.id).reduce((sum, payment) => sum + payment.amount, 0); }
export function unassignedFeeCredit(event: PlannerEvent) { return Math.max(0, (event.prospect?.feePayments || []).filter(payment => !payment.invoiceId).reduce((sum, payment) => sum + payment.amount, 0)); }
export function applyFeeCredit(eventId: string, invoiceId: string, amount: number, allocationId: string) {
  let found = false;
  updatePlannerEvent(eventId, event => {
    found = true;
    if (event.prospect?.feePayments.some(payment => payment.creditAllocationId === allocationId)) return event;
    const invoice = event.plannerInvoices?.find(invoice => invoice.id === invoiceId);
    if (!invoice || !allocationId || !Number.isFinite(amount) || amount <= 0 || Math.abs(amount * 100 - Math.round(amount * 100)) > .001 || amount > unassignedFeeCredit(event) + .001 || amount > invoice.amount - invoicePaid(event, invoice) + .001) throw Error("Apply no more than the received fee credit or this invoice’s balance.");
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
function validDate(value: string) { const date = new Date(`${value}T00:00:00Z`); return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value; }
export function savePlannerInvoice(eventId: string, invoice: PlannerInvoice) {
  let found = false;
  updatePlannerEvent(eventId, event => {
    found = true;
    if (event.prospect?.closedAt) throw Error("Reopen this prospect before creating an invoice.");
    if (!invoice.title.trim() || !invoice.number.trim() || !Number.isFinite(invoice.amount) || invoice.amount <= 0 || !Number.isSafeInteger(Math.round(invoice.amount * 100)) || Math.abs(invoice.amount * 100 - Math.round(invoice.amount * 100)) > .001) throw Error("Add an invoice title, number and amount above zero with up to two decimal places.");
    if (!validDate(invoice.issuedOn) || invoice.dueOn && (!validDate(invoice.dueOn) || invoice.dueOn < invoice.issuedOn)) throw Error("Choose an issue date and a due date on or after it.");
    if (invoice.currency !== (event.planningFeeCurrency || event.currency || "NGN")) throw Error("The invoice must use the prospect’s currency.");
    const other = (event.plannerInvoices || []).filter(entry => entry.id !== invoice.id);
    if (other.reduce((sum, entry) => sum + entry.amount, 0) + invoice.amount > feeSummary(event).total + .001) throw Error("The invoices cannot exceed your agreed planning fee. Update your fee first.");
    const current = event.plannerInvoices?.find(entry => entry.id === invoice.id);
    if (current && invoice.amount < invoicePaid(event, current)) throw Error("The invoice cannot be less than payments already recorded.");
    const changed = current && (["number", "title", "amount", "currency", "issuedOn", "dueOn"] as const).some(key => current[key] !== invoice[key]);
    const revisions = changed ? [...(current.revisions || []), { number: current.number, title: current.title, amount: current.amount, currency: current.currency, issuedOn: current.issuedOn, dueOn: current.dueOn, savedAt: new Date().toISOString() }] : current?.revisions;
    const next = { ...invoice, ...(current ? { sharedToken: current.sharedToken || invoice.sharedToken, sentAt: current.sentAt || invoice.sentAt, createdAt: current.createdAt, revisions } : {}) };
    return { ...event, plannerInvoices: current ? event.plannerInvoices!.map(entry => entry.id === invoice.id ? next : entry) : [...other, next] };
  });
  if (!found) throw Error("This prospect no longer exists.");
}
export function recordFeePayment(eventId: string, invoiceId: string, amount: number, date: string, reference: string, id = crypto.randomUUID()) {
  let found = false;
  updatePlannerEvent(eventId, event => {
    found = true;
    if (event.prospect?.feePayments.some(payment => payment.id === id)) return event;
    const invoice = event.plannerInvoices?.find(entry => entry.id === invoiceId);
    if (!invoice) throw Error("This invoice is no longer available.");
    if (!Number.isFinite(amount) || amount <= 0 || Math.abs(amount * 100 - Math.round(amount * 100)) > .001 || amount > invoice.amount - invoicePaid(event, invoice) + .001 || amount > feeSummary(event).balance + .001) throw Error("Enter a payment above zero, no more than the invoice or fee balance, with up to two decimal places.");
    if (!validDate(date) || date > new Date().toLocaleDateString("sv-SE", { timeZone: event.timeZone || "Africa/Lagos" })) throw Error("Choose a payment date.");
    return { ...event, prospect: { ...event.prospect!, feePayments: [...(event.prospect?.feePayments || []), { id, invoiceId, amount, date, reference: reference.trim() }] } };
  });
  if (!found) throw Error("This prospect no longer exists.");
}
export function sharePlannerInvoice(eventId: string, invoiceId: string) {
  const event = getPlannerEventById(eventId), invoice = event?.plannerInvoices?.find(entry => entry.id === invoiceId);
  if (!event || !invoice) throw Error("This invoice is no longer available.");
  const token = invoice.sharedToken || crypto.randomUUID();
  savePlannerInvoice(eventId, { ...invoice, sharedToken: token, sentAt: invoice.sentAt || new Date().toISOString() });
  return token;
}

/** A duplicate starts as an unsaved draft and cannot copy receipts or public links. */
export function duplicateInvoiceDraft(event: PlannerEvent, invoice: PlannerInvoice): PlannerInvoice {
  const available = Math.max(0, feeSummary(event).total - (event.plannerInvoices || []).reduce((sum, item) => sum + item.amount, 0));
  return { id: crypto.randomUUID(), number: `INV-${Date.now().toString().slice(-6)}`, title: invoice.title, amount: Math.min(invoice.amount, available), currency: invoice.currency, issuedOn: new Date().toLocaleDateString("sv-SE", { timeZone: event.timeZone || "Africa/Lagos" }), dueOn: "", createdAt: new Date().toISOString() };
}
