import { formatBudgetMoney } from "@/lib/planner-budget";
import { formatShortEventDate, type PlannerEvent } from "@/lib/planner-events";
import { invoiceLines, invoicePaid, invoiceRecipient, type PlannerInvoice } from "@/lib/planner-invoices";
import { invoiceInstallments, invoiceLineTotal, invoiceTotals } from "@/lib/invoice-totals";
import type { PlannerBankAccount } from "@/lib/planner-profile-types";
import { InvoicePaymentDetails } from "./invoice-payment-details";

export function InvoicePaper({ event, invoice, brand, accounts }: { event?: PlannerEvent; invoice: PlannerInvoice; brand: string; accounts: PlannerBankAccount[] }) {
  const lines = invoiceLines(invoice);
  const { subtotal, discount, vat, total } = invoiceTotals(lines, invoice.discountRate, invoice.vatRate);
  const paid = invoicePaid(event, invoice), schedule = invoiceInstallments(invoice, paid);
  const money = (amount: number) => formatBudgetMoney(amount, invoice.currency);
  return <article className="min-w-0 space-y-5 rounded-2xl border border-[#e6dfce] bg-white p-4 shadow-sm sm:p-6" aria-label="Client invoice">
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eee8dc] pb-4">
      <div className="flex min-w-0 items-center gap-2"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#f3e7cc] text-xs font-semibold text-[#7e5d27]" aria-hidden="true">{brand.trim().slice(0, 2).toUpperCase()}</span><p className="break-words text-sm font-semibold">{brand}</p></div>
      <div className="text-right"><h2 className="text-xl font-semibold text-[#84632d]">Invoice</h2><p className="mt-1 break-words text-xs text-text-secondary">{invoice.number}</p></div>
    </header>
    <div className="flex flex-wrap justify-between gap-3 text-xs">
      <div><p className="text-[10px] font-semibold uppercase tracking-wide text-text-tertiary">Bill to</p><p className="mt-1 break-words text-sm font-semibold">{invoiceRecipient(event, invoice).name || "Client name"}</p>{event && <p className="mt-1 text-text-secondary">{event.name}</p>}</div>
      <dl className="space-y-1 text-text-secondary"><div className="flex gap-2"><dt>Issued</dt><dd>{invoice.issuedOn ? formatShortEventDate(invoice.issuedOn) : "—"}</dd></div><div className="flex gap-2"><dt>{schedule.length > 1 ? "First due" : "Due"}</dt><dd>{schedule[0]?.dueOn ? formatShortEventDate(schedule[0].dueOn) : "On receipt"}</dd></div></dl>
    </div>
    <div className="overflow-x-auto rounded-xl border border-[#eee8dc]"><table className="w-full border-collapse text-left text-xs">
      <thead className="bg-[#f8f4eb] text-[10px] uppercase text-[#7e6336]"><tr>{["Description", "Qty", "Unit price", "Total"].map(label => <th scope="col" key={label} className="px-2 py-3 font-semibold first:px-3 not-first:text-right">{label}</th>)}</tr></thead>
      <tbody className="divide-y divide-border-subtle">{lines.map(line => <tr key={line.id}><td className="min-w-20 [overflow-wrap:anywhere] px-3 py-3">{line.description || "Item description"}</td><td className="px-2 py-3 text-right tabular-nums">{line.quantity}</td><td className="whitespace-nowrap px-2 py-3 text-right text-text-secondary">{money(line.unitPrice)}</td><td className="whitespace-nowrap px-2 py-3 text-right font-semibold">{money(invoiceLineTotal(line))}</td></tr>)}</tbody>
    </table></div>
    <dl className="ml-auto w-full max-w-64 space-y-2 text-xs text-text-secondary">
      <div className="flex justify-between gap-3"><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
      {Boolean(discount) && <div className="flex justify-between gap-3"><dt>Discount ({invoice.discountRate}%)</dt><dd>−{money(discount)}</dd></div>}
      {Boolean(invoice.vatRate) && <div className="flex justify-between gap-3"><dt>VAT ({invoice.vatRate}%)</dt><dd>{money(vat)}</dd></div>}
      <div className="flex justify-between gap-3 rounded-lg bg-[#f8f2e4] px-3 py-2.5 text-sm font-semibold text-[#755521]"><dt>{paid ? "Invoice total" : "Total due"}</dt><dd>{money(total)}</dd></div>
      {paid > 0 && <><div className="flex justify-between gap-3"><dt>Received</dt><dd>{money(paid)}</dd></div><div className="flex justify-between gap-3 font-semibold text-text-primary"><dt>Balance due</dt><dd>{money(Math.max(0, total - paid))}</dd></div></>}
    </dl>
    {!!invoice.installments?.length && <section className="border-t border-border-subtle pt-4"><h3 className="text-xs font-semibold">Payment schedule</h3><dl className="mt-2 space-y-1.5 text-xs text-text-secondary">{schedule.map((row, index) => <div key={row.id} className="flex justify-between gap-3"><dt>{row.label || `Instalment ${index + 1}`} · {row.dueOn ? formatShortEventDate(row.dueOn) : "Date to be set"}</dt><dd className="font-medium">{money(row.amount)}</dd></div>)}</dl></section>}
    <InvoicePaymentDetails accounts={accounts} currency={invoice.currency} client />
  </article>;
}
