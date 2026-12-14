export type InvoiceLine = { id: string; description: string; quantity: number; unitPrice: number };
export type InvoiceInstallment = { id: string; label: string; percentage: number; dueOn: string };

export function invoiceMoneyValue(amount: number) {
  return Number.isFinite(amount) && amount >= 0 && Number.isSafeInteger(Math.round(amount * 100))
    && Math.abs(amount * 100 - Math.round(amount * 100)) < .001;
}
export const roundInvoiceMoney = (amount: number) => Math.round((amount + Number.EPSILON) * 100) / 100;
const hundredths = (amount: number) => Math.round(amount * 100);
const lineCents = (line: InvoiceLine) => Math.round(hundredths(line.quantity) * hundredths(line.unitPrice) / 100);
export const invoiceLineTotal = (line: InvoiceLine) => lineCents(line) / 100;

export function invoiceTotals(lines: readonly InvoiceLine[], discountRate = 0, vatRate = 0) {
  const subtotal = lines.reduce((sum, line) => sum + lineCents(line), 0);
  const discount = Math.round(subtotal * hundredths(discountRate) / 10000);
  const vat = Math.round((subtotal - discount) * hundredths(vatRate) / 10000);
  return { subtotal: subtotal / 100, discount: discount / 100, vat: vat / 100, total: (subtotal - discount + vat) / 100 };
}

export function validInvoiceDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// Allocate all cents in date order, with earlier instalments paid first.
export function invoiceInstallments(invoice: { amount: number; dueOn: string; installments?: readonly InvoiceInstallment[] }, paid = 0) {
  const rows = invoice.installments?.length
    ? [...invoice.installments].sort((a, b) => a.dueOn.localeCompare(b.dueOn))
    : [{ id: "balance", label: "Full payment", percentage: 100, dueOn: invoice.dueOn }];
  let percentage = 0;
  let allocated = 0;
  let received = Math.max(0, hundredths(paid));
  return rows.map(row => {
    percentage += hundredths(row.percentage);
    const next = Math.round(hundredths(invoice.amount) * percentage / 10000);
    const amount = next - allocated;
    const used = Math.max(0, Math.min(received, amount));
    allocated = next;
    received -= used;
    return { ...row, amount: amount / 100, balance: (amount - used) / 100 };
  });
}
