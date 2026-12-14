"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { AlertTriangle, Copy, FileText, Mail, Plus, ReceiptText, Send, Trash2, WhatsApp } from "@/components/ui/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { budgetToday, currencies, formatBudgetMoney } from "@/lib/planner-budget";
import { usePlannerClients } from "@/lib/planner-clients";
import { feeSummary } from "@/lib/planner-prospects";
import { invoicePaid, invoiceRecipient, invoiceLines, invoiceExceedsFee, unassignedFeeCredit, applyFeeCredit, recordFeePayment, savePlannerInvoice, sharePlannerInvoice, duplicateInvoiceDraft, validatePlannerInvoice, useStandaloneInvoices, type InvoiceRecipient, type PlannerInvoice } from "@/lib/planner-invoices";
import { invoiceTotals, type InvoiceInstallment, type InvoiceLine } from "@/lib/invoice-totals";
import { formatShortEventDate, usePlannerEvents, type PlannerEvent } from "@/lib/planner-events";
import { printInvoiceDocument } from "@/lib/invoice-document";
import { usePlannerProfile } from "@/lib/planner-business";
import { InvoicePaper } from "./invoice-paper";
import { InvoicePaymentDetails } from "./invoice-payment-details";
import { ServiceDialog } from "../guest-services/service-ui";

type Action = "view" | "payment" | "paid" | "revise" | "duplicate";
const addLine = (description = "", unitPrice = 0): InvoiceLine => ({ id: crypto.randomUUID(), description, quantity: 1, unitPrice });

export function PlannerInvoiceDialog({ event: initialEvent, initial, billTo, sourceInquiryId, allowEventChange = false, onClose, initialAction = "view" }: {
  event?: PlannerEvent; initial?: PlannerInvoice; billTo?: InvoiceRecipient; sourceInquiryId?: string;
  allowEventChange?: boolean; onClose: () => void; initialAction?: Action;
}) {
  const profile = usePlannerProfile(), plans = usePlannerEvents(), clients = usePlannerClients(), standalone = useStandaloneInvoices();
  const formId = useId();
  const paymentId = useRef<string | null>(null), allocationId = useRef<string | null>(null);
  const [eventId, setEventId] = useState(initialEvent?.id);
  const event = plans.find(plan => plan.id === eventId) ?? (initialEvent?.id === eventId ? initialEvent : undefined);
  const fee = event ? feeSummary(event) : undefined;
  const [invoice, setInvoice] = useState<PlannerInvoice>(() => {
    if (initial) return initialAction === "duplicate" ? duplicateInvoiceDraft(initialEvent, initial) : initial;
    const title = initialEvent ? "Planning fee" : "Services";
    const amount = Math.max(0, (fee?.total ?? 0) - (initialEvent?.plannerInvoices ?? []).reduce((sum, row) => sum + row.amount, 0));
    return { id: crypto.randomUUID(), number: `INV-${Date.now().toString().slice(-6)}`, title, sourceInquiryId, amount, lines: [addLine(initialEvent ? title : "", amount)],
      billTo: billTo ?? (initialEvent ? { clientId: initialEvent.clientId, name: initialEvent.clientName, email: initialEvent.prospect?.clientEmail, phone: initialEvent.prospect?.clientPhone } : { name: "" }),
      currency: initialEvent?.planningFeeCurrency || initialEvent?.currency || profile.defaultCurrency || "NGN", issuedOn: budgetToday(), dueOn: "", createdAt: new Date().toISOString() };
  });
  const [saved, setSaved] = useState(Boolean(initial) && initialAction !== "revise" && initialAction !== "duplicate");
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [shareLink, setShareLink] = useState("");
  const [showContact, setShowContact] = useState(false);
  const [paying, setPaying] = useState(initialAction === "payment" || initialAction === "paid");
  const [paymentAmount, setPaymentAmount] = useState(() => initial ? String(Math.max(0, initial.amount - invoicePaid(initialEvent, initial))) : "");
  const [paymentDate, setPaymentDate] = useState(budgetToday()), [reference, setReference] = useState("");
  const stored = (event ? event.plannerInvoices : standalone)?.find(row => row.id === invoice.id);
  const current = saved ? stored ?? invoice : invoice;
  const lines = invoiceLines(current);
  const totals = invoiceTotals(lines, current.discountRate, current.vatRate);
  const display = { ...current, amount: totals.total };
  const client = invoiceRecipient(event, current);
  const paid = invoicePaid(event, current), balance = Math.max(0, current.amount - paid), credit = Math.min(balance, unassignedFeeCredit(event));
  const format = (amount: number) => formatBudgetMoney(amount, current.currency);
  const paymentOnly = initialAction === "payment" || initialAction === "paid";

  function patch(fields: Partial<PlannerInvoice>) {
    setInvoice(value => ({ ...value, ...fields }));
    setError("");
  }

  function chooseEvent(id: string) {
    const next = plans.find(plan => plan.id === id);
    setEventId(next?.id);
    patch({
      currency: next?.planningFeeCurrency || next?.currency || current.currency,
      ...(!client.name && next ? { billTo: { clientId: next.clientId, name: next.clientName, email: next.prospect?.clientEmail, phone: next.prospect?.clientPhone } } : {}),
    });
  }

  function patchLine(id: string, fields: Partial<InvoiceLine>) {
    patch({ lines: lines.map(line => line.id === id ? { ...line, ...fields } : line) });
  }
  function patchInstallment(id: string, fields: Partial<InvoiceInstallment>) {
    patch({ installments: current.installments?.map(row => row.id === id ? { ...row, ...fields } : row) });
  }
  function usePlanningFee() {
    if (!fee) return;
    patch({ lines: [addLine("Planning fee", fee.total)], discountRate: 0, vatRate: 0 });
  }

  function persist(send = false) {
    try {
      const validated = validatePlannerInvoice(display, event);
      const token = send ? validated.sharedToken ?? crypto.randomUUID() : undefined;
      const next = token ? { ...validated, sharedToken: token, sentAt: validated.sentAt ?? new Date().toISOString() } : validated;
      savePlannerInvoice(eventId, next);
      setInvoice(next); setSaved(true); setError("");
      if (token) setShareLink(`${window.location.origin}/invoice/${token}`);
      else setNotice("Invoice saved.");
    } catch (problem) { setError(problem instanceof Error ? problem.message : "The invoice could not be saved."); }
  }

  function previewPdf() {
    try { printInvoiceDocument(event, validatePlannerInvoice(display, event), profile.brand, false, profile.accounts); setError(""); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "Could not open the PDF preview."); }
  }

  function share() {
    try {
      const token = sharePlannerInvoice(eventId, current.id);
      setShareLink(`${window.location.origin}/invoice/${token}`);
      setError("");
    } catch (problem) { setError(problem instanceof Error ? problem.message : "The link could not be prepared."); }
  }

  function submitPayment(form: FormEvent) {
    form.preventDefault();
    try {
      paymentId.current ??= crypto.randomUUID();
      recordFeePayment(eventId, current.id, Number(paymentAmount), paymentDate, reference, paymentId.current);
      setPaying(false); setNotice("Payment recorded."); setError("");
    } catch (problem) { setError(problem instanceof Error ? problem.message : "Payment could not be recorded."); }
  }

  const paymentForm = <form onSubmit={submitPayment} className="space-y-3">
    <p className="text-xs text-text-secondary">Record money you’ve already received.</p>
    <Input label={`Amount received (${current.currency})`} type="number" min="0.01" max={balance} step="0.01" required readOnly={initialAction === "paid"} value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} />
    <Input label="Payment date" type="date" required max={budgetToday()} value={paymentDate} onChange={e => setPaymentDate(e.target.value)} />
    <Input label="Reference" placeholder="Bank transfer reference" value={reference} onChange={e => setReference(e.target.value)} />
    {error && <p role="alert" className="text-xs text-error">{error}</p>}
    <div className="flex justify-end"><Button size="sm" type="submit">Save payment</Button></div>
  </form>;

  if (paymentOnly) return <ServiceDialog title={initialAction === "paid" ? "Mark as paid" : "Record payment"} description={`${current.number} · ${client.name || event?.name || "Invoice"}`} onClose={onClose}>
    <div className="mb-4 flex justify-between rounded-lg bg-background-subtle p-3 text-sm"><span>Balance left</span><strong>{format(balance)}</strong></div>
    {paying ? paymentForm : <p role="status" className="rounded-lg bg-success-soft p-3 text-sm text-success">{notice}</p>}
  </ServiceDialog>;

  if (saved) {
    const message = `Hi ${client.name}, here is the total for invoice ${current.number} from ${profile.brand}: ${format(current.amount)}. ${current.title}.`;
    const phone = (client.phone || "").replace(/\D/g, "");
    return <ServiceDialog title={current.number} description={current.title} onClose={onClose} wide>
      <div className="space-y-4">
        <InvoicePaper event={event} invoice={display} brand={profile.brand} accounts={profile.accounts} />
        <InvoicePaymentDetails accounts={profile.accounts} currency={current.currency} />
        {shareLink && <section className="space-y-3 rounded-xl border border-border-subtle p-4" aria-label="Send invoice">
          <h3 className="text-sm font-semibold">Send invoice</h3>
          <p className="text-xs leading-5 text-text-secondary">Open a message and attach the invoice PDF. Use the preview link to review the invoice here.</p>
          <Input label="Invoice preview link" readOnly value={shareLink} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" leadingIcon={<Copy className="size-4" />} onClick={async () => { try { await navigator.clipboard.writeText(shareLink); setNotice("Invoice link copied."); } catch { setError("Select and copy the link from the field."); } }}>Copy link</Button>
            <a className={buttonVariants({ size: "sm", variant: "outline" })} href={`mailto:${encodeURIComponent(client.email || "")}?subject=${encodeURIComponent(`Invoice ${current.number}`)}&body=${encodeURIComponent(message)}`}><Mail className="size-4" />Open email</a>
            {phone && <a target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "sm", variant: "outline" })} href={`https://wa.me/${phone}?text=${encodeURIComponent(message)}`}><WhatsApp className="size-4" />Open WhatsApp</a>}
          </div>
        </section>}
        {event && credit > 0 && <section className="rounded-xl border border-[#e6d9b7] bg-[#fffbef] p-4"><p className="text-xs font-semibold">{format(credit)} already received before invoicing</p><p className="mt-1 text-xs text-text-secondary">Apply that payment to this invoice.</p><Button className="mt-3" size="sm" variant="outline" onClick={() => {
          try { allocationId.current ??= crypto.randomUUID(); applyFeeCredit(event.id, current.id, credit, allocationId.current); allocationId.current = null; setNotice("Received fee credit applied."); setError(""); }
          catch (problem) { setError(problem instanceof Error ? problem.message : "Could not apply fee credit."); }
        }}>Apply received credit</Button></section>}
        <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={share}>{shareLink ? "Show send options" : "Share invoice"}</Button><Button size="sm" variant="outline" onClick={previewPdf}>Preview PDF</Button><Button size="sm" variant="outline" disabled={!balance} onClick={() => { paymentId.current = null; setPaying(!paying); setPaymentAmount(String(balance)); }}>Record payment</Button></div>
        {paying && paymentForm}
        {!!current.revisions?.length && <details className="rounded-xl border border-border-subtle p-4"><summary className="cursor-pointer text-xs font-semibold">Version history · {current.revisions.length + 1} versions</summary><ol className="mt-3 space-y-3">{current.revisions.map((revision, index) => <li key={`${revision.savedAt}:${index}`} className="border-t border-border-subtle pt-3 text-xs"><p className="font-medium">Version {index + 1} · {revision.number}</p><p className="mt-1 text-text-secondary">{revision.title} · {formatBudgetMoney(revision.amount, revision.currency)}</p><p className="mt-1 text-text-tertiary">Issued {formatShortEventDate(revision.issuedOn)} · Due {revision.dueOn ? formatShortEventDate(revision.dueOn) : "on receipt"}</p></li>)}</ol></details>}
        {!paying && error && <p role="alert" className="text-xs text-error">{error}</p>}{notice && <p role="status" className="text-xs text-brand-primary">{notice}</p>}
      </div>
    </ServiceDialog>;
  }

  const title = initialAction === "revise" ? "Create updated version" : initialAction === "duplicate" ? "Duplicate invoice" : "New invoice";
  const footer = <div className="flex flex-wrap items-center justify-between gap-3">
    <p className="text-xs text-text-secondary">Total due <strong className="ml-1 text-sm text-text-primary">{format(totals.total)}</strong></p>
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" type="submit" form={formId} variant="outline" leadingIcon={<FileText className="size-4" />}>{initialAction === "revise" ? "Save updated version" : "Save draft"}</Button>
      <Button size="sm" type="button" variant="outline" onClick={previewPdf}>Preview PDF</Button>
      <Button size="sm" type="button" leadingIcon={<Send className="size-4" />} onClick={() => persist(true)}>Send</Button>
    </div>
    {error && <p role="alert" className="w-full text-xs text-error">{error}</p>}
  </div>;
  return <ServiceDialog title={title} description="Add your charges and review the invoice your client will receive." contentClassName="max-w-6xl" bodyClassName="p-0" footer={footer} onClose={onClose}>
    <div className="grid min-w-0 md:grid-cols-2">
      <form id={formId} onSubmit={e => { e.preventDefault(); persist(); }} className="min-w-0 space-y-5 p-4 md:max-h-[70dvh] md:overflow-y-auto sm:p-6">
        <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-semibold">Bill to</legend>
          <Select ariaLabel="Choose a client" value={client.clientId || "manual"} onValueChange={value => {
            const selected = clients.find(row => row.id === value);
            patch({ billTo: selected ? { clientId: selected.id, name: selected.name, email: selected.email, phone: selected.phone } : { name: "" } });
          }} options={[{ value: "manual", label: "Enter a name manually" }, ...clients.map(row => ({ value: row.id, label: row.name })), ...(client.clientId && !clients.some(row => row.id === client.clientId) ? [{ value: client.clientId, label: client.name }] : [])]} />
          <Input label="Client name" required value={client.name} onChange={e => patch({ billTo: { ...client, clientId: undefined, name: e.target.value } })} />
          <button type="button" aria-expanded={showContact} onClick={() => setShowContact(value => !value)} className="text-xs font-semibold text-brand-primary hover:underline">{showContact ? "Hide contact details" : "Add or edit contact details"}</button>
          {showContact && <div className="grid gap-3 sm:grid-cols-2"><Input label="Email" type="email" value={client.email || ""} onChange={e => patch({ billTo: { ...client, email: e.target.value } })} /><Input label="Phone or WhatsApp" type="tel" value={client.phone || ""} onChange={e => patch({ billTo: { ...client, phone: e.target.value } })} /></div>}
        </fieldset>
        {allowEventChange && !initial ? <Select label="Link to event or lead" optional value={eventId || "none"} onValueChange={chooseEvent} options={[{ value: "none", label: "No linked event" }, ...plans.filter(plan => !plan.prospect?.closedAt && !plan.cancelledAt).map(plan => ({ value: plan.id, label: plan.name }))]} /> : event && <p className="rounded-lg bg-background-subtle p-3 text-xs">Linked to <strong>{event.name}</strong></p>}
        <Input label="Invoice title" required value={current.title} onChange={e => patch({ title: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Invoice number" required value={current.number} onChange={e => patch({ number: e.target.value })} />
          <Select label="Currency" value={current.currency} disabled={Boolean(event || initialAction === "revise")} onValueChange={currency => patch({ currency })} options={currencies.map(row => ({ value: row.code, label: row.label }))} />
          <Input label="Issue date" type="date" required value={current.issuedOn} onChange={e => patch({ issuedOn: e.target.value })} />
          <Input label="Due date" type="date" min={current.issuedOn} value={current.dueOn} disabled={Boolean(current.installments?.length)} onChange={e => patch({ dueOn: e.target.value })} />
        </div>
        <fieldset className="space-y-2.5 border-t border-border-subtle pt-3">
          <legend className="text-sm font-semibold">Line items</legend>
          {lines.map((line, index) => <div key={line.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] gap-2 rounded-xl bg-background-subtle p-2.5">
            <div className="col-span-3"><Input label={`Description ${index + 1}`} required value={line.description} onChange={e => patchLine(line.id, { description: e.target.value })} /></div>
            <Input label={`Qty ${index + 1}`} type="number" min=".01" step=".01" required value={line.quantity || ""} onChange={e => patchLine(line.id, { quantity: Number(e.target.value) })} />
            <Input label={`Unit price ${index + 1}`} type="number" min="0" step=".01" required value={line.unitPrice} onChange={e => patchLine(line.id, { unitPrice: Number(e.target.value) })} />
            <Button type="button" size="sm" className="mt-auto size-9 px-0" variant="ghost" aria-label={`Remove line ${index + 1}`} disabled={lines.length === 1} onClick={() => patch({ lines: lines.filter(row => row.id !== line.id) })}><Trash2 className="size-4" /></Button>
          </div>)}
          <Button type="button" size="sm" variant="outline" leadingIcon={<Plus className="size-4" />} onClick={() => patch({ lines: [...lines, addLine()] })}>Add line item</Button>
          {fee && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle p-3">
            <p className="text-xs text-text-secondary">Agreed planning fee <strong className="text-text-primary">{format(fee.total)}</strong></p><Button type="button" size="sm" variant="outline" disabled={!fee.total} onClick={usePlanningFee}>Use your planning fee</Button>
          </div>}
          {event && invoiceExceedsFee(event, display) && <p className="flex items-start gap-2 rounded-lg border border-[#ead6a7] bg-[#fff8e7] p-3 text-xs text-[#715321]"><AlertTriangle className="size-4 shrink-0" aria-hidden="true" />The total invoiced for this plan is above the agreed planning fee. You can still save or send.</p>}
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Discount (%)" type="number" min="0" max="100" step=".01" value={current.discountRate ?? ""} placeholder="0" onChange={e => patch({ discountRate: Number(e.target.value) })} />
          <Input label="VAT (%)" type="number" min="0" max="100" step=".01" value={current.vatRate ?? ""} placeholder="0" onChange={e => patch({ vatRate: Number(e.target.value) })} />
        </div>
        <fieldset className="space-y-3 border-t border-border-subtle pt-3"><legend className="text-sm font-semibold">Payment schedule</legend>
          <p className="text-xs text-text-secondary">{current.installments?.length ? "Set a date for each instalment. Together they must add up to 100%." : "Collect the total in one payment, or split it into instalments."}</p>
          {current.installments?.map((row, index) => <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] gap-2">
            <Input label={`Payment ${index + 1} (%)`} type="number" min=".01" max="100" step=".01" required value={row.percentage || ""} onChange={e => patchInstallment(row.id, { percentage: Number(e.target.value) })} />
            <Input label={`Due date ${index + 1}`} type="date" min={current.issuedOn} required value={row.dueOn} onChange={e => patchInstallment(row.id, { dueOn: e.target.value })} />
            <Button type="button" size="sm" variant="ghost" className="mt-auto size-9 px-0" aria-label={`Remove instalment ${index + 1}`} onClick={() => patch({ installments: current.installments?.filter(entry => entry.id !== row.id) })}><Trash2 className="size-4" /></Button>
          </div>)}
          <Button type="button" size="sm" variant="outline" leadingIcon={<Plus className="size-4" />} onClick={() => {
            const schedule = current.installments ?? [];
            const row = (percentage: number, dueOn: string) => ({ id: crypto.randomUUID(), label: "", percentage, dueOn });
            patch({ installments: schedule.length ? [...schedule, row(Math.max(0, 100 - schedule.reduce((sum, entry) => sum + entry.percentage, 0)), "")] : [row(50, current.dueOn), row(50, "")], dueOn: "" });
          }}>{current.installments?.length ? "Add instalment" : "Split into instalments"}</Button>
        </fieldset>
      </form>
      <div className="min-w-0 border-t border-border-subtle bg-[#f6f5f0] p-4 md:max-h-[70dvh] md:overflow-y-auto md:border-l md:border-t-0 sm:p-6"><p className="mb-3 text-xs font-semibold text-text-secondary">Live preview</p><InvoicePaper event={event} invoice={display} brand={profile.brand} accounts={profile.accounts} /></div>
    </div>
  </ServiceDialog>;
}

export function ProspectInvoiceCard({ event }: { event: PlannerEvent }) {
  const [open, setOpen] = useState(false), [creating, setCreating] = useState(false);
  const invoice = event.plannerInvoices?.at(-1);
  return <section className="rounded-2xl border border-border-subtle bg-white p-5"><h2 className="flex items-center gap-2 text-base font-semibold"><ReceiptText className="size-5 text-[#b58a45]" />Invoice</h2>{invoice ? <><p className="mt-3 text-xl font-semibold tabular-nums">{formatBudgetMoney(invoice.amount, invoice.currency)}</p><p className="mt-1 text-xs text-text-secondary">{invoice.number} · {invoice.amount - invoicePaid(event, invoice) <= .001 ? "Paid" : "Payment pending"}</p></> : <p className="mt-3 text-sm leading-6 text-text-secondary">Turn your agreed planning fee into a clear invoice.</p>}<Button type="button" size="sm" variant="outline" className="mt-4" disabled={!invoice && Boolean(event.prospect?.closedAt)} onClick={() => { setCreating(!invoice); setOpen(true); }}>{invoice ? "Open / share invoice" : "Create invoice"}</Button>{open && <PlannerInvoiceDialog key={creating ? "new" : invoice?.id} event={event} initial={creating ? undefined : invoice} onClose={() => setOpen(false)} />}</section>;
}
