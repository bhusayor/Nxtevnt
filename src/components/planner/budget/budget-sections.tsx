"use client";
import { Input } from "@/components/ui/input";


export { BudgetTable } from "./budget-table";
export { UpcomingPayments } from "./upcoming-payments";
export { BudgetStatusBadge, VendorStatusBadge } from "./budget-status-badges";
import { BudgetStatusBadge } from "./budget-status-badges";
import { QuoteContactPills } from "./quote-channels";
import { formatBudgetAmountInput } from "./budget-amount-input";
import { useState, type FormEvent } from "react";
import { CircleDollarSign, Pencil, ReceiptText, Wallet } from "@/components/ui/icons";

import { compactOverviewMoney } from "@/lib/event-overview-summary";
import { OverviewMetricCard } from "@/components/planner/overview-metric-card";
import { Button } from "@/components/ui/button";
import type { PlannerEvent } from "@/lib/planner-events";
import { formatBudgetMoney, isBooked, itemBalance, paymentStatus, type BudgetGroup, type BudgetItem } from "@/lib/planner-budget";
import { upcomingBudgetPaymentRows } from "@/lib/budget-payment-rows";
import { budgetVendorContact } from "@/lib/budget-vendor-contact";
import { usePlannerVendorReplies } from "@/lib/planner-vendor-replies";
import { cn } from "@/lib/utils/cn";

export function BudgetedCard({ budgeted, clientBudget, currency, onSaveClientBudget }: { budgeted: number; clientBudget: number | null; currency: string; onSaveClientBudget?: (amount: number) => string | null }) {
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const difference = clientBudget === null ? null : clientBudget - budgeted;
  const percent = clientBudget && clientBudget > 0 ? Math.min(100, Math.max(0, Math.round(budgeted / clientBudget * 100))) : 0;

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(amount.replaceAll(",", ""));
    if (!/^[\d,]+(?:\.\d{0,2})?$/.test(amount) || !Number.isSafeInteger(Math.round(value * 100)) || value <= 0) { setError("Enter a client budget above zero."); return; }
    const failure = onSaveClientBudget?.(value);
    if (failure) { setError(failure); return; }
    setError("");
    setEditing(false);
  }

  function beginEdit() {
    setAmount(clientBudget === null ? "" : clientBudget.toLocaleString("en-NG", { maximumFractionDigits: 2 }));
    setError("");
    setEditing(true);
  }

  const currencySymbol = new Intl.NumberFormat("en-NG", { style: "currency", currency }).formatToParts(0).find((part) => part.type === "currency")?.value ?? currency;

  if (!editing) return <OverviewMetricCard label="Budgeted" value={formatBudgetMoney(budgeted,currency)} icon={CircleDollarSign} tone="lilac" detail={<span className="flex w-full flex-wrap items-center justify-between gap-1"><span className="inline-flex items-center gap-1">{clientBudget === null ? "Set client budget" : `Client budget ${compactOverviewMoney(clientBudget,currency)}`}{onSaveClientBudget&&<Pencil className="size-3.5" aria-hidden="true"/>}</span>{clientBudget!==null&&<span className={difference!==null&&difference<0?"text-[#9b631f]":"text-brand-primary"}>{difference!==null&&difference<0?`Over by ${compactOverviewMoney(Math.abs(difference),currency)}`:"On track"}</span>}</span>} onClick={onSaveClientBudget ? beginEdit : undefined} progress={clientBudget ? {value:percent,label:"Budgeted against client budget"}:undefined} />;
  return <article className="flex min-w-0 flex-col rounded-2xl border border-border-subtle bg-white p-4 text-left shadow-[0_8px_26px_-23px_rgba(20,45,30,.35)] sm:p-5">
    <div className="flex items-start justify-between gap-2"><span className="pt-0.5 text-sm font-semibold text-text-secondary">{editing ? "Client budget" : "Budgeted"}</span><span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f1edf8] text-[#705987]"><CircleDollarSign className="size-[18px]" weight="bold" aria-hidden="true" /></span></div>
    {editing ? <form onSubmit={save} className="flex flex-1 flex-col">
      <label htmlFor="client-budget-amount" className="sr-only">Client budget amount</label>
      <div className="mt-3 flex min-w-0 items-baseline gap-1 border-b-2 border-[#a693b9] pb-1.5 text-[1.375rem] font-semibold leading-tight tracking-[-0.045em] text-text-primary focus-within:border-brand-primary sm:text-[1.5rem]"><span aria-hidden="true">{currencySymbol}</span><Input id="client-budget-amount" autoFocus onFocus={(event) => event.currentTarget.select()} inputMode="decimal" value={amount} onChange={(event) => { setAmount(formatBudgetAmountInput(event.target.value)); setError(""); }} placeholder="0" aria-invalid={Boolean(error)} className="min-w-0 w-full bg-transparent text-[1.375rem] font-semibold tracking-[-0.045em] tabular-nums outline-none placeholder:text-text-tertiary sm:text-[1.5rem]" /></div>
      <div className="mt-auto pt-4"><p className="rounded-xl bg-[#f7f4fb] px-3 py-2.5 text-sm font-medium text-[#705987]">Budgeted plan · {formatBudgetMoney(budgeted, currency)}</p>{error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}<div className="mt-3 flex flex-wrap gap-2"><Button type="submit" size="sm">Save client budget</Button><Button type="button" size="sm" variant="ghost" onClick={() => { setEditing(false); setError(""); }}>Cancel</Button></div></div>
    </form> : <>
      <strong className="mt-3 block break-words text-[1.375rem] font-semibold leading-tight tracking-[-0.045em] tabular-nums text-text-primary sm:text-[1.5rem]">{formatBudgetMoney(budgeted, currency)}</strong>
      {clientBudget !== null && <div className="mt-3" role="progressbar" aria-label="Budgeted against client budget" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><div className="h-1.5 overflow-hidden rounded-full bg-[#eee9f5]"><span className={cn("block h-full rounded-full transition-[width] duration-500", difference !== null && difference < 0 ? "bg-[#d69a52]" : "bg-[#8b72a8]")} style={{ width: `${percent}%` }} /></div></div>}
      <div className="mt-auto pt-4"><div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-[#f7f4fb] px-3 py-2.5 text-sm">{onSaveClientBudget ? <button type="button" onClick={beginEdit} className="inline-flex min-h-7 items-center gap-1 font-medium text-[#705987] hover:underline">{clientBudget === null ? "Set client budget" : `Client budget ${formatBudgetMoney(clientBudget, currency)}`}<Pencil className="size-3.5 shrink-0" aria-hidden="true" /></button> : <span className="font-medium text-[#705987]">{clientBudget === null ? "Client budget not set" : `Client budget ${formatBudgetMoney(clientBudget, currency)}`}</span>}{difference !== null && <span className={cn("ml-auto rounded-lg px-2 py-1 font-semibold tabular-nums", difference < 0 ? "bg-[#fff1d6] text-[#80540a]" : difference > 0 ? "bg-[#eaf4ed] text-[#37634a]" : "bg-[#edf1ef] text-[#4f6558]")}>{difference < 0 ? `Over by ${formatBudgetMoney(Math.abs(difference), currency)}` : difference > 0 ? `Under by ${formatBudgetMoney(difference, currency)}` : "On budget"}</span>}</div></div>
    </>}
  </article>;
}

export function BudgetSummary({ clientBudget, items, currency, onSaveClientBudget, filter = "all", onFilter }: { clientBudget: number | null; items: BudgetItem[]; currency: string; onSaveClientBudget?: (amount: number) => string | null; filter?:string; onFilter?:(filter:string)=>void }) {
  const budgeted = items.reduce((sum, item) => sum + item.budgeted, 0);
  const invoiced = items.reduce((sum, item) => sum + item.invoiced, 0);
  const paid = items.reduce((sum, item) => sum + item.paid, 0);
  const remaining = invoiced - paid;
  const metrics = [
    { label: "Invoiced", value: formatBudgetMoney(invoiced, currency), detail: "Show invoiced items", filter: "invoiced", icon: ReceiptText, tone: "blue" as const },
    { label: "Paid", value: formatBudgetMoney(paid, currency), detail: "Show paid items", filter: "paid", icon: CircleDollarSign, tone: "amber" as const, progress: invoiced > 0 ? { value: Math.round(paid / invoiced * 100), label: "Payments against invoices" } : undefined },
    { label: "Remaining", value: formatBudgetMoney(remaining, currency), detail: "Show unpaid items", filter: "unpaid", icon: Wallet, tone: "sage" as const },
  ];
  return <section aria-label="Budget summary" className="grid grid-cols-2 gap-3 xl:grid-cols-4"><BudgetedCard budgeted={budgeted} clientBudget={clientBudget} currency={currency} onSaveClientBudget={onSaveClientBudget} />{metrics.map((metric) => <OverviewMetricCard key={metric.label} {...metric} pressed={filter === metric.filter} onClick={onFilter ? ()=>onFilter(filter === metric.filter ? "all" : metric.filter) : undefined} compact className="[&>div:first-child>span:first-child]:text-sm [&>div:last-child>div]:text-sm" />)}</section>;
}

export function BudgetProgress({ items }: { items: BudgetItem[] }) {
  const bookable = items.filter((item) => item.status !== "cancelled");
  if (!bookable.length) return null;
  const booked = bookable.filter(isBooked).length;
  const percent = Math.round(booked / bookable.length * 100);
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border-subtle bg-white px-4 py-3 text-sm"><span className="font-semibold text-text-primary">{booked} of {bookable.length} booked</span><div role="progressbar" aria-label="Budget items booked" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-1.5 min-w-28 flex-1 overflow-hidden rounded-full bg-[#eef0ed]"><span className="block h-full rounded-full bg-[#6f9878]" style={{ width: `${percent}%` }} /></div><span className="font-medium text-text-secondary">{percent}% booked</span></div>;
}

type ListProps = { items: BudgetItem[]; groups: BudgetGroup[]; currency: string; events?: readonly PlannerEvent[]; onView: (item: BudgetItem) => void; onEditContact?: (item: BudgetItem) => void };
export function BookingsTable({ items, groups, currency, events, onView, onEditContact }: ListProps) {
  const replies = usePlannerVendorReplies();
  const booked = items.filter((item) => isBooked(item) && item.status !== "cancelled");
  const groupNames = new Map(groups.map((group) => [group.id, group.name]));
  const eventNames = new Map(events?.map((event) => [event.id, event.name]) ?? []);
  const paymentRows = upcomingBudgetPaymentRows(booked);
  const nextPayment = (item: BudgetItem) => paymentRows.find(row => row.item.id === item.id);
  function vendor(item: BudgetItem) {
    const contact = budgetVendorContact(item, replies);
    const hasContact = Boolean(contact.phone || contact.whatsapp || contact.email);
    return <div className="min-w-0">
      <p className="text-sm font-semibold text-text-primary">{item.vendor || "Vendor not named"}</p>
      {contact.name && <p className="mt-1 text-sm text-text-secondary">{contact.name}</p>}
      {contact.phone && <p className="mt-1 break-words text-sm tabular-nums text-text-secondary">{contact.phone}</p>}
      {contact.email && <p className="mt-1 break-all text-sm text-text-secondary">{contact.email}</p>}
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <QuoteContactPills vendor={item.vendor || "vendor"} phone={contact.phone} whatsappNumber={contact.whatsapp} email={contact.email} />
        {onEditContact && <button type="button" onClick={() => onEditContact(item)} className="min-h-9 text-sm font-medium text-text-secondary underline underline-offset-2">{hasContact ? "Edit contact" : "Add contact"}</button>}
        {!onEditContact && !hasContact && <span className="text-sm text-text-tertiary">No contact details saved</span>}
      </div>
    </div>;
  }
  function payment(item: BudgetItem) {
    const next = nextPayment(item);
    return next ? <div><p className="whitespace-nowrap font-semibold tabular-nums">{formatBudgetMoney(next.amount, item.currency || currency)}</p><p className="mt-1 text-sm text-text-secondary">{new Date(next.date + "T12:00:00Z").toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</p><p className="mt-1 text-sm text-text-tertiary">{next.label}</p></div> : <span className="text-sm text-text-tertiary">{itemBalance(item) > 0 ? "No payment scheduled" : "Paid in full"}</span>;
  }
  if (!booked.length) return <div className="rounded-xl border border-border-subtle bg-white px-6 py-14 text-center"><ReceiptText className="mx-auto size-8 text-text-tertiary" /><h3 className="mt-3 text-sm font-semibold">No bookings yet</h3><p className="mt-1 text-sm text-text-secondary">Items with a booked vendor will appear here, even before work or payments begin.</p></div>;
  return <div className="overflow-hidden rounded-xl border border-border-subtle bg-white"><div className="hidden overflow-x-auto md:block"><table className="planner-data-table w-full min-w-[760px] text-left text-sm"><thead className="border-b border-border-subtle bg-[#fafbfa] text-sm uppercase tracking-wider text-text-tertiary"><tr>{["Vendor & contact", "Service", "Next payment", "Balance", ""].map((heading) => <th key={heading} className="whitespace-nowrap px-5 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-border-subtle">{booked.map((item) => <tr key={item.id} className="align-top hover:bg-[#fcfdfc]"><td className="w-[32%] px-5 py-5">{vendor(item)}</td><td className="px-5 py-5"><p className="font-medium">{item.name}</p><p className="mt-1 text-sm text-text-tertiary">{groupNames.get(item.groupId)}</p>{events && <p className="mt-1 text-sm text-text-secondary">{eventNames.get(item.eventId || "") || "Event"}</p>}</td><td className="px-5 py-5">{payment(item)}</td><td className="px-5 py-5"><p className="whitespace-nowrap font-semibold tabular-nums">{formatBudgetMoney(itemBalance(item), item.currency || currency)}</p><div className="mt-2"><BudgetStatusBadge status={paymentStatus(item)} /></div></td><td className="px-5 py-5"><button type="button" onClick={() => onView(item)} className="whitespace-nowrap text-sm font-semibold text-brand-primary hover:underline">{events ? "Open event" : "View booking"}</button></td></tr>)}</tbody></table></div><div className="divide-y divide-border-subtle md:hidden">{booked.map((item) => <article key={item.id} className="p-4">{vendor(item)}<div className="mt-4 border-t border-border-subtle pt-3"><p className="text-sm font-medium">{item.name}</p><p className="mt-1 text-sm text-text-tertiary">{groupNames.get(item.groupId)}{events ? ` · ${eventNames.get(item.eventId || "") || "Event"}` : ""}</p></div><div className="mt-4 grid grid-cols-2 gap-4 text-sm"><div><p className="mb-1.5 text-sm text-text-tertiary">Next payment</p>{payment(item)}</div><div><p className="text-sm text-text-tertiary">Balance</p><p className="mt-1.5 font-semibold tabular-nums">{formatBudgetMoney(itemBalance(item), item.currency || currency)}</p><div className="mt-2"><BudgetStatusBadge status={paymentStatus(item)} /></div></div></div><button type="button" onClick={() => onView(item)} className="mt-4 min-h-8 text-sm font-semibold text-brand-primary">{events ? "Open event budget" : "View booking"}</button></article>)}</div></div>;
}
