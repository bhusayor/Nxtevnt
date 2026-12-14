import { invoiceLines, invoicePaid, invoicePayments, invoiceRecipient, type PlannerInvoice } from "./planner-invoices";
import { formatShortEventDate, type PlannerEvent } from "./planner-events";
import { formatBudgetMoney } from "./planner-budget";
import { invoiceInstallments, invoiceLineTotal, invoiceTotals } from "./invoice-totals";
import { defaultPaymentAccount } from "./planner-payment-accounts";
import type { PlannerBankAccount } from "./planner-profile-types";

const escape = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

/** The same amounts and document fields as the on-screen invoice. */
export function invoiceDocumentHtml(event: PlannerEvent | undefined, invoice: PlannerInvoice, brand: string, receipt = false, accounts: PlannerBankAccount[] = []) {
  const money = (value: number) => escape(formatBudgetMoney(value, invoice.currency));
  const paid = invoicePaid(event, invoice);
  const lines = invoiceLines(invoice);
  const { subtotal, discount, vat, total } = invoiceTotals(lines, invoice.discountRate, invoice.vatRate);
  const schedule = invoiceInstallments(invoice, paid);
  const account = defaultPaymentAccount(accounts, invoice.currency);
  if (receipt && paid <= 0) throw Error("Record a payment before generating a receipt.");
  const summary = (label: string, value: string, className = "") => `<div class="${className}"><dt>${label}</dt><dd>${value}</dd></div>`;
  const dates = `<div><p>Issued ${escape(formatShortEventDate(invoice.issuedOn))}</p><p>${schedule.length > 1 ? "First due" : "Due"} ${schedule[0]?.dueOn ? escape(formatShortEventDate(schedule[0].dueOn)) : "on receipt"}</p></div>`;
  const rows = receipt ? invoicePayments(event, invoice).map(payment => `<tr><td>${escape(formatShortEventDate(payment.date))}</td><td>${escape(payment.reference || "Payment")}</td><td>${money(payment.amount)}</td></tr>`).join("")
    : lines.map(line => `<tr><td>${escape(line.description)}</td><td>${escape(line.quantity)}</td><td>${money(line.unitPrice)}</td><td>${money(invoiceLineTotal(line))}</td></tr>`).join("");
  const headings = (receipt ? ["Date", "Reference", "Amount received"] : ["Description", "Qty", "Unit price", "Total"]).map(label => `<th scope="col">${label}</th>`).join("");
  const totals = `${receipt ? "" : summary("Subtotal", money(subtotal)) + (discount ? summary(`Discount (${invoice.discountRate}%)`, `−${money(discount)}`) : "") + (invoice.vatRate ? summary(`VAT (${invoice.vatRate}%)`, money(vat)) : "")}${summary(paid || receipt ? "Invoice total" : "Total due", money(total), "total")}${paid ? summary("Received", money(paid)) + summary("Balance due", money(Math.max(0, total - paid))) : ""}`;
  const paymentDetails = !receipt && account?.verification === "verified" ? `<section><h2>Payment account · ${escape(invoice.currency)}</h2><p>${escape(account.bank)} · ${escape(account.name)}</p><p>${escape(account.number)}</p></section>` : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${receipt ? "Receipt" : "Invoice"} ${escape(invoice.number)}</title><style>
    @page{size:A4;margin:18mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#263a31;font-size:12px;line-height:1.55;max-width:800px;margin:20px auto}header,.meta{display:flex;justify-content:space-between;gap:18px}header{padding-bottom:18px;border-bottom:1px solid #e6dfce}.brand,h1{font-size:20px;font-weight:700}h1{margin:0;color:#84632d}.meta{margin-top:22px}h2{font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#666}p{margin:4px 0}table{width:100%;border-collapse:collapse;margin:20px 0}th,td{padding:10px;border-bottom:1px solid #eee8dc;vertical-align:top}th{background:#f8f4eb;color:#7e6336;text-transform:uppercase;font-size:10px}td,th{text-align:right}td:first-child,th:first-child{text-align:left;overflow-wrap:anywhere}.totals{max-width:270px;margin-left:auto}.totals div,section dl div{display:flex;justify-content:space-between;gap:10px;padding:5px 0}dd{margin:0}.total{background:#f8f2e4;padding:8px!important;font-weight:bold;color:#755521}section{margin-top:20px;border-top:1px solid #eee8dc;padding-top:10px}tr,dl,section{break-inside:avoid}@media print{body{margin:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
    </style></head><body><header><div class="brand">${escape(brand)}</div><div><h1>${receipt ? "Payment receipt" : "Invoice"}</h1><p>${escape(invoice.number)}</p></div></header>
    <div class="meta"><div><h2>${receipt ? "Received from" : "Bill to"}</h2><p><strong>${escape(invoiceRecipient(event, invoice).name || "Client")}</strong></p>${event ? `<p>${escape(event.name)}</p>` : ""}</div>${receipt ? "" : dates}</div>
    <table><thead><tr>${headings}</tr></thead><tbody>${rows}</tbody></table><dl class="totals">${totals}</dl>
    ${!receipt && invoice.installments?.length ? `<section><h2>Payment schedule</h2><dl>${schedule.map((row, index) => summary(escape(row.label || `Instalment ${index + 1}`) + " · " + escape(formatShortEventDate(row.dueOn)), money(row.amount))).join("")}</dl></section>` : ""}${paymentDetails}</body></html>`;
}
export function printInvoiceDocument(event: PlannerEvent | undefined, invoice: PlannerInvoice, brand: string, receipt = false, accounts: PlannerBankAccount[] = []) {
  const html = invoiceDocumentHtml(event, invoice, brand, receipt, accounts);
  const popup = window.open("", "_blank", "width=900,height=800");
  if (!popup) throw Error("Allow pop-ups to open the PDF preview, then choose Save as PDF.");
  popup.opener = null;
  popup.document.open(); popup.document.write(html); popup.document.close();
  popup.focus(); popup.requestAnimationFrame(() => popup.print());
}
