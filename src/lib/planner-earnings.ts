import type { PlannerEvent } from "./planner-events";
import { feeSummary, type FeePayment } from "./planner-prospects";
import { invoicePaid, invoicePayments, invoiceRecipient, type InvoiceRecipient, type PlannerInvoice } from "./planner-invoices";
import { invoiceInstallments, roundInvoiceMoney, validInvoiceDate } from "./invoice-totals";

export type EarningsBasis = "paid" | "event";
export const earningsTypes = ["Wedding", "Corporate", "Party", "Other"] as const;
export type EarningsType = typeof earningsTypes[number];
export type EarningsReceipt = { key: string; client: string; title: string; currency: string; type: EarningsType; date: string; payment: FeePayment };
export function plannerInvoiceState(event: PlannerEvent | undefined, invoice: PlannerInvoice): "Paid" | "Partially paid" | "Sent" | "Draft" {
  const paid = invoicePaid(event, invoice);
  return paid >= invoice.amount - .001 ? "Paid" : paid > .001 ? "Partially paid" : invoice.sharedToken || invoice.sentAt ? "Sent" : "Draft";
}
export function earningsEventType(event?: PlannerEvent): EarningsType {
  if (event?.eventTypeCategory === "other") return "Other";
  const type = (event?.eventTypeCategory || event?.type || "").toLowerCase();
  if (type.includes("wedd")) return "Wedding";
  if (type.includes("corporate")) return "Corporate";
  if (/party|parties|birthday|anniversar/.test(type)) return "Party";
  return "Other";
}

type EarningsDue = { id: string; dueOn: string; amount: number; recipient?: InvoiceRecipient };
export type EarningsBalanceRow = { id: string; title: string; client: InvoiceRecipient; event?: PlannerEvent; invoice?: PlannerInvoice; currency: string; agreed: number; received: number; balance: number; due: EarningsDue[] };

function invoiceDues(invoice: PlannerInvoice, event?: PlannerEvent) {
  if (!invoice.sentAt && !invoice.sharedToken && !invoicePaid(event, invoice)) return [];
  return invoiceInstallments(invoice, invoicePaid(event, invoice)).filter(row => row.balance > 0 && row.dueOn)
    .map(row => ({ id: `${invoice.id}:${row.id}`, dueOn: row.dueOn, amount: row.balance, recipient: invoiceRecipient(event, invoice) }));
}
export function earningsBalanceRows(events: readonly PlannerEvent[], standalone: readonly PlannerInvoice[]) {
  const rows: EarningsBalanceRow[] = [];
  for (const event of events) {
    if (event.cancelledAt || event.prospect?.closedAt) continue;
    const fee = feeSummary(event), invoices = event.plannerInvoices ?? [];
    const issued = invoices.filter(invoice => invoice.sharedToken || invoice.sentAt || invoicePaid(event, invoice) > 0);
    if (!fee.total && !fee.paid && !issued.length) continue;
    const due = issued.flatMap(invoice => invoiceDues(invoice, event)).sort((a, b) => a.dueOn.localeCompare(b.dueOn));
    const invoiceBalance = issued.reduce((sum, invoice) => sum + Math.max(0, invoice.amount - invoicePaid(event, invoice)), 0);
    const client = { clientId: event.clientId, name: event.clientName, email: event.prospect?.clientEmail, phone: event.prospect?.clientPhone };
    rows.push({ id: `event:${event.id}`, title: event.name, event, client, currency: event.planningFeeCurrency || event.currency || "NGN", agreed: fee.total, received: fee.paid, balance: roundInvoiceMoney(Math.max(fee.balance, invoiceBalance)), due });
  }
  for (const invoice of standalone) {
    const received = invoicePaid(undefined, invoice);
    if (!invoice.sentAt && !invoice.sharedToken && !received) continue;
    rows.push({ id: `invoice:${invoice.id}`, title: invoice.title, client: invoiceRecipient(undefined, invoice), invoice, currency: invoice.currency, agreed: invoice.amount, received, balance: roundInvoiceMoney(Math.max(0, invoice.amount - received)), due: invoiceDues(invoice) });
  }
  return rows;
}

export function plannerRevenue(events: readonly PlannerEvent[], year: string, currency = "all", { basis = "paid", standalone = [] }: { basis?: EarningsBasis; standalone?: readonly PlannerInvoice[] } = {}) {
  const totals: Record<string, { paid: number; outstanding: number; fees: number; uninvoiced: number }> = {};
  const months: Record<string, number[]> = {};
  const receipts: EarningsReceipt[] = [];
  const totalsFor = (code: string) => {
    months[code] ??= Array(12).fill(0);
    return totals[code] ??= { paid: 0, outstanding: 0, fees: 0, uninvoiced: 0 };
  };
  function addReceipt(payment: FeePayment, code: string, title: string, client: string, key: string, event?: PlannerEvent) {
    const date = basis === "event" ? event?.date : payment.date;
    if (!date || !validInvoiceDate(date) || date.slice(0, 4) !== year) return;
    const month = Number(date.slice(5, 7)) - 1;
    const total = totalsFor(code);
    total.paid = roundInvoiceMoney(total.paid + payment.amount);
    months[code][month] = roundInvoiceMoney(months[code][month] + payment.amount);
    receipts.push({ key: `${key}:${payment.id}`, client, title, currency: code, type: earningsEventType(event), date, payment });
  }
  for (const event of events) {
    const code = event.planningFeeCurrency || event.currency || "NGN";
    if (currency !== "all" && code !== currency) continue;
    for (const payment of event.prospect?.feePayments || []) addReceipt(payment, code, event.name, event.clientName, event.id, event);
  }
  for (const invoice of standalone) {
    if (currency !== "all" && invoice.currency !== currency) continue;
    for (const payment of invoicePayments(undefined, invoice)) addReceipt(payment, invoice.currency, invoice.title, invoiceRecipient(undefined, invoice).name, invoice.id);
  }
  for (const row of earningsBalanceRows(events, standalone)) {
    if (currency !== "all" && row.currency !== currency) continue;
    const total = totalsFor(row.currency);
    total.outstanding = roundInvoiceMoney(total.outstanding + row.balance);
    total.fees += row.agreed;
    if (row.event) total.uninvoiced += Math.max(0, row.agreed - (row.event.plannerInvoices ?? []).reduce((sum, invoice) => sum + invoice.amount, 0));
  }
  return { totals, months, receipts };
}
