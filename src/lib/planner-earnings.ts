import type { PlannerEvent } from "./planner-events";
import { feeSummary } from "./planner-prospects";
import { invoicePaid, type PlannerInvoice } from "./planner-invoices";
export function plannerInvoiceState(event: PlannerEvent, invoice: PlannerInvoice) {
  const paid = invoicePaid(event, invoice);
  return paid >= invoice.amount - .001 ? "Paid" : paid > .001 ? "Partially paid" : invoice.sharedToken || invoice.sentAt ? "Sent" : "Draft";
}
export function plannerRevenue(events: readonly PlannerEvent[], year: string, currency = "all") {
  const totals: Record<string, { paid: number; outstanding: number; fees: number; uninvoiced: number }> = {};
  const months: Record<string, number[]> = {};
  const rows = events.filter(event => currency === "all" || (event.planningFeeCurrency || event.currency || "NGN") === currency);
  for (const event of rows) {
    const code = event.planningFeeCurrency || event.currency || "NGN", summary = feeSummary(event);
    const total = totals[code] ||= { paid: 0, outstanding: 0, fees: 0, uninvoiced: 0 };
    months[code] ||= Array(12).fill(0);
    // Invoice payments already live in the fee ledger. Never add invoice-paid totals again.
    for (const payment of event.prospect?.feePayments || []) if (payment.date?.slice(0, 4) === year) { total.paid += payment.amount; const month = Number(payment.date.slice(5, 7)) - 1; if (month >= 0 && month < 12) months[code][month] += payment.amount; }
    if (!event.cancelledAt && !event.prospect?.closedAt) { total.outstanding += summary.balance; total.fees += summary.total; total.uninvoiced += Math.max(0, summary.total - (event.plannerInvoices || []).reduce((sum, invoice) => sum + invoice.amount, 0)); }
  }
  return { totals, months };
}
