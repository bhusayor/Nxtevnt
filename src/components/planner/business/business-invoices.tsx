"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus, ReceiptText } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatShortEventDate, usePlannerEvents, useBrowserReady } from "@/lib/planner-events";
import { budgetToday, currencies, formatBudgetMoney } from "@/lib/planner-budget";
import { invoicePaid, invoicePayments, invoiceRecipient, nextInvoicePayment, useStandaloneInvoices, type PlannerInvoice } from "@/lib/planner-invoices";
import { earningsBalanceRows, plannerInvoiceState, plannerRevenue, type EarningsBasis } from "@/lib/planner-earnings";
import { usePlannerInquiries, type PlannerInquiry } from "@/lib/planner-business";
import { useInvoiceReminders } from "@/lib/invoice-reminders";
import { PlannerInvoiceDialog } from "./invoice-dialog";
import { InvoiceRowActions } from "./invoice-row-actions";
import { InvoiceEarnings } from "./invoice-earnings";
import { ServiceDialog } from "../guest-services/service-ui";
import { TableIdentity, BusinessBadge, BusinessEmpty, BusinessHeader, BusinessMetric, BusinessPagination, BusinessTabs, businessPanel } from "./business-ui";
import { cn } from "@/lib/utils/cn";
import type { PlannerEvent } from "@/lib/planner-events";

export function CurrencyAmounts({ values, fallback = "NGN" }: { values: Record<string, number>; fallback?: string }) {
  const entries = Object.entries(values);
  return <>{entries.length ? entries.map(([code, value]) => <span key={code} className="whitespace-nowrap">{formatBudgetMoney(value, code)}</span>) : formatBudgetMoney(0, fallback)}</>;
}

type InvoiceRow = { event?: PlannerEvent; invoice: PlannerInvoice; status: ReturnType<typeof plannerInvoiceState> };
type Selection = { eventId?: string; invoiceId?: string; request?: PlannerInquiry };

export function BusinessInvoicesPage() {
  const events = usePlannerEvents(), inquiries = usePlannerInquiries(), ready = useBrowserReady(), standalone = useStandaloneInvoices(), reminders = useInvoiceReminders();
  const today = budgetToday();
  const [tab, setTab] = useState("invoices"), [query, setQuery] = useState(""), [state, setState] = useState("All");
  const [currency, setCurrency] = useState("all"), [year, setYear] = useState(() => today.slice(0, 4)), [page, setPage] = useState(0);
  const [basis, setBasis] = useState<EarningsBasis>("paid"), [selected, setSelected] = useState<Selection | null>(null), [requestsOpen, setRequestsOpen] = useState(false);
  const balances = useMemo(() => earningsBalanceRows(events, standalone), [events, standalone]);

  const all: InvoiceRow[] = [
    ...events.flatMap(event => (event.plannerInvoices || []).map<InvoiceRow>(invoice => ({ event, invoice, status: plannerInvoiceState(event, invoice) }))),
    ...standalone.map<InvoiceRow>(invoice => ({ invoice, status: plannerInvoiceState(undefined, invoice) })),
  ];
  const filteredInvoices = all.filter(row => currency === "all" || row.invoice.currency === currency);
  const visible = filteredInvoices.filter(({ event, invoice, status }) => {
    if (state === "Unpaid" ? !["Sent", "Partially paid"].includes(status) : state !== "All" && state !== status && !(state === "Sent" && status === "Partially paid")) return false;
    return `${event?.name || ""} ${invoiceRecipient(event, invoice).name} ${invoice.number} ${invoice.title}`.toLowerCase().includes(query.trim().toLowerCase());
  });
  const revenue = plannerRevenue(events, year, currency, { basis: tab === "earnings" ? basis : "paid", standalone });
  const paid: Record<string, number> = {}, outstanding: Record<string, number> = {};
  for (const [code, total] of Object.entries(revenue.totals)) { paid[code] = total.paid; outstanding[code] = total.outstanding; }
  const sent = filteredInvoices.filter(({ invoice }) => (invoice.sentAt || invoice.sharedToken) && (invoice.sentAt || invoice.createdAt).slice(0, 4) === year).length;
  const invoiceOutstanding: Record<string, number> = {};
  for (const { event, invoice } of filteredInvoices.filter(row => row.invoice.sharedToken || row.invoice.sentAt)) {
    invoiceOutstanding[invoice.currency] = (invoiceOutstanding[invoice.currency] || 0) + Math.max(0, invoice.amount - invoicePaid(event, invoice));
  }
  const drafts = filteredInvoices.filter(row => row.status === "Draft").length;
  const waiting = inquiries.filter(inquiry => inquiry.status === "open" && inquiry.senderType !== "vendor" &&
    /quote|quotation|estimate|planning[\s-]+fee/i.test(`${inquiry.subject} ${inquiry.requestDetail || ""}`) &&
    !all.some(row => row.invoice.sourceInquiryId === inquiry.id && (row.invoice.sharedToken || row.invoice.sentAt)));
  const safePage = Math.min(page, Math.max(0, Math.ceil(visible.length / 10) - 1));
  const years = [...new Set([
    today.slice(0, 4),
    ...events.flatMap(event => [event.date.slice(0, 4), ...(event.prospect?.feePayments || []).map(payment => payment.date.slice(0, 4))]),
    ...standalone.flatMap(invoice => [invoice.issuedOn.slice(0, 4), ...invoicePayments(undefined, invoice).map(payment => payment.date.slice(0, 4))]),
  ])].filter(Boolean).sort().reverse();
  const selectedEvent = events.find(event => event.id === selected?.eventId);
  const selectedInvoice = (selectedEvent ? selectedEvent.plannerInvoices ?? [] : standalone).find(invoice => invoice.id === selected?.invoiceId);

  function reply(request: PlannerInquiry) {
    const draft = all.find(row => row.invoice.sourceInquiryId === request.id && row.status === "Draft");
    const event = events.find(row => !row.cancelledAt && !row.prospect?.closedAt && row.sourceInquiryId === request.id)
      ?? events.find(row => !row.cancelledAt && !row.prospect?.closedAt && row.clientName.trim().toLowerCase() === request.name.trim().toLowerCase());
    setSelected({ eventId: draft ? draft.event?.id : event?.id, invoiceId: draft?.invoice.id, request });
    setRequestsOpen(false);
  }

  return <div className="mx-auto max-w-7xl space-y-5">
    <BusinessHeader title="Invoices & earnings" description="What you’ve billed and the money you’ve received." action={<div className="flex flex-wrap gap-2"><Link href="/planner/settings?tab=payment-accounts" className="inline-flex min-h-8 items-center rounded-lg border border-border-default bg-white px-3 text-sm font-semibold">Payment accounts</Link><Button size="sm" leadingIcon={<Plus className="size-4" />} onClick={() => setSelected({})}>New invoice</Button></div>} />
    <div className="flex flex-wrap items-end justify-between gap-3">
      <BusinessTabs value={tab} onChange={setTab} items={[{ value: "invoices", label: "Invoices" }, { value: "earnings", label: "Earnings" }]} />
      <div className="flex gap-2"><div className="w-28"><Select ariaLabel="Financial year" value={year} onValueChange={setYear} options={years.map(value => ({ value, label: value }))} /></div><div className="w-40"><Select ariaLabel="Invoice currency" value={currency} onValueChange={value => { setCurrency(value); setPage(0); }} options={[{ value: "all", label: "All currencies" }, ...currencies.map(item => ({ value: item.code, label: item.code }))]} /></div></div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <BusinessMetric label={`Paid in ${year}`} value={<CurrencyAmounts values={paid} />} detail="Show paid invoices" pressed={state === "Paid" && tab === "invoices"} onClick={() => {setTab("invoices");setState(state === "Paid" ? "All" : "Paid");setPage(0);}} />
      <BusinessMetric label="Outstanding invoices" value={<CurrencyAmounts values={tab === "invoices" ? invoiceOutstanding : outstanding} />} detail="Show unpaid invoices" tone="gold" pressed={state === "Unpaid" && tab === "invoices"} onClick={() => {setTab("invoices");setState(state === "Unpaid" ? "All" : "Unpaid");setPage(0);}} />
      <BusinessMetric label="Invoices sent" value={sent} detail="Show sent invoices" tone="blue" pressed={state === "Sent" && tab === "invoices"} onClick={() => {setTab("invoices");setState(state === "Sent" ? "All" : "Sent");setPage(0);}} />
      <BusinessMetric label="Drafts ready to send" value={drafts} detail="Show drafts" tone="orange" pressed={state === "Draft" && tab === "invoices"} onClick={() => {setTab("invoices");setState(state === "Draft" ? "All" : "Draft");setPage(0);}} />
    </div>
    {tab === "earnings" ? <InvoiceEarnings year={year} currency={currency} basis={basis} onBasis={setBasis} revenue={revenue} balances={balances.filter(row => currency === "all" || row.currency === currency)} reminders={reminders} /> : <>
      {waiting.length > 0 && <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ead9af] bg-[#fffaf0] p-4"><div className="flex items-center gap-3"><ReceiptText className="size-5 text-[#aa8743]" /><div><p className="text-sm font-semibold">{waiting.length} client {waiting.length === 1 ? "request is" : "requests are"} waiting</p><p className="mt-1 text-sm text-text-secondary">Review what clients are asking for and reply with an invoice.</p></div></div><Button size="sm" variant="outline" onClick={() => setRequestsOpen(true)}>Open client requests</Button></section>}
      <div className="flex flex-wrap items-center gap-3"><div className="flex flex-wrap gap-1">{["All", "Draft", "Sent", "Paid"].map(value => <button key={value} type="button" aria-pressed={state === value} onClick={() => { setState(value); setPage(0); }} className={cn("rounded-full px-3 py-2 text-sm", state === value ? "bg-brand-primary font-semibold text-white" : "bg-white text-text-secondary")}>{value === "Draft" ? "Drafts" : value}</button>)}</div><div className="w-40"><Select ariaLabel="Invoice status" value={state} onValueChange={value=>{setState(value);setPage(0);}} options={["All","Draft","Sent","Paid","Unpaid"].map(value=>({value,label:value === "Draft"?"Drafts":value}))} /></div><div className="ml-auto w-full sm:w-72"><Input aria-label="Search invoices" value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} placeholder="Search invoice, client or event" /></div></div>
      {!ready ? <div className="h-40 animate-pulse rounded-2xl bg-white" /> : visible.length ? <>
        <div className={cn(businessPanel, "overflow-x-auto")}><table className="planner-data-table w-full min-w-[1240px] text-left text-sm">
          <thead className="bg-[#f6f8f5] text-sm uppercase tracking-wide text-text-tertiary"><tr>{["Invoice", "Client / event", "Issued / due", "Amount", "Paid", "Status", "Actions"].map(label => <th key={label} scope="col" className={cn("px-4 py-3 font-medium", label === "Actions" && "text-right")}>{label}</th>)}</tr></thead>
          <tbody className="divide-y divide-border-subtle">{visible.slice(safePage * 10, safePage * 10 + 10).map(({ event, invoice, status }) => {
            const due = nextInvoicePayment(event, invoice)?.dueOn || invoice.dueOn;
            return <tr key={`${event?.id || "standalone"}:${invoice.id}`} className="hover:bg-[#fafbf8]">
              <td className="px-4 py-4"><p className="font-semibold">{invoice.number}</p><p className="mt-1 max-w-44 truncate text-sm text-text-tertiary" title={invoice.title}>{invoice.title}</p></td>
              <td className="px-4 py-4"><TableIdentity name={invoiceRecipient(event, invoice).name || "Client to be confirmed"} detail={event && <Link href={`/planner/events/${event.id}`} title={event.name} className="flex max-w-52 items-center gap-1 text-sm text-brand-primary"><span className="truncate">{event.name}</span><ArrowUpRight className="size-3 shrink-0" /></Link>} /></td>
              <td className="whitespace-nowrap px-4 py-4 text-text-secondary"><time dateTime={invoice.issuedOn}>{formatShortEventDate(invoice.issuedOn)}</time><span className="mt-1 block text-sm text-text-tertiary">{status !== "Paid" && <>Due {due ? <time dateTime={due}>{formatShortEventDate(due)}</time> : "on receipt"}</>}</span></td>
              <td className="whitespace-nowrap px-4 py-4 font-medium tabular-nums">{formatBudgetMoney(invoice.amount, invoice.currency)}</td>
              <td className="whitespace-nowrap px-4 py-4 tabular-nums">{formatBudgetMoney(invoicePaid(event, invoice), invoice.currency)}</td>
              <td className="whitespace-nowrap px-4 py-4"><BusinessBadge tone={status === "Paid" ? "green" : status === "Draft" ? "neutral" : "gold"}>{status}</BusinessBadge></td>
              <td className="px-4 py-4"><InvoiceRowActions event={event} invoice={invoice} onView={() => setSelected({ eventId: event?.id, invoiceId: invoice.id })} /></td>
            </tr>;
          })}</tbody>
        </table></div><BusinessPagination count={visible.length} page={safePage} setPage={setPage} /></> : <BusinessEmpty title={all.length ? "No invoices match" : "Create your first invoice"} detail={all.length ? "Try another search, currency or status." : "Bill a client directly or link the invoice to an event or lead."} />}
    </>}
    {requestsOpen && <ServiceDialog title="Client requests" description="Review what the client needs, then reply with an invoice." onClose={() => setRequestsOpen(false)}>
      <div className="space-y-3">{waiting.map(inquiry => <article key={inquiry.id} className="rounded-xl border border-border-subtle p-4"><p className="text-sm font-semibold">{inquiry.name}</p><p className="mt-1 text-sm text-text-secondary">{inquiry.subject}</p><p className="mt-2 text-sm leading-6 text-text-tertiary">{inquiry.message}</p><Button size="sm" className="mt-3" onClick={() => reply(inquiry)}>Reply with invoice</Button></article>)}</div>
    </ServiceDialog>}
    {selected && <PlannerInvoiceDialog key={selected.invoiceId || selected.request?.id || "new"} event={selectedEvent} initial={selectedInvoice} sourceInquiryId={selected.request?.id}
      billTo={selected.request ? { name: selected.request.name, email: selected.request.email, phone: selected.request.phone } : undefined}
      initialAction={selected.request && selectedInvoice ? "revise" : "view"} allowEventChange onClose={() => setSelected(null)} />}
  </div>;
}
