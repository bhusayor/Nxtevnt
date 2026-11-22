"use client";

import { useBrowserReady, usePlannerEvents } from "@/lib/planner-events";
import { eventProposals, proposalTotal, lineTotal } from "@/lib/budget-proposals";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { usePlannerProfile } from "@/lib/planner-business";
import { InvoicePaymentDetails } from "./business/invoice-payment-details";
import { invoicePaid } from "@/lib/planner-invoices";

export function SharedProspectDocument({ token, kind }: { token: string; kind: "proposal" | "invoice" }) {
  const ready = useBrowserReady(), events = usePlannerEvents(), profile = usePlannerProfile();
  const owner = events.find(event => kind === "proposal" ? eventProposals(event).some(proposal => proposal.shareToken === token && proposal.sharedAt) : event.plannerInvoices?.some(invoice => invoice.sharedToken === token));
  if (!ready) return <div className="mx-auto mt-20 h-80 max-w-xl animate-pulse rounded-2xl bg-white" />;
  if (!owner) return <main className="p-10 text-center text-sm">This document link is not available.</main>;
  const proposal = eventProposals(owner).find(proposal => proposal.shareToken === token), invoice = owner.plannerInvoices?.find(invoice => invoice.sharedToken === token);
  return <main className="min-h-screen bg-[#f1f4ec] px-4 py-10"><article className="mx-auto max-w-2xl space-y-6 rounded-3xl border border-[#dfdfd1] bg-white p-6 sm:p-10"><header className="border-b border-border-subtle pb-5"><p className="text-xs font-semibold text-brand-primary">{profile.brand}</p><p className="mt-5 text-[11px] font-semibold uppercase tracking-widest text-[#a18145]">{kind}</p><h1 className="mt-2 text-2xl font-semibold">{kind === "proposal" ? proposal?.name : invoice?.number}</h1><p className="mt-2 text-sm text-text-secondary">{owner.name}</p></header>{kind === "proposal" && proposal ? <><p className="text-sm leading-6 text-text-secondary">{proposal.description}</p>{proposal.groups.map(group => <section key={group.id}><h2 className="border-b border-border-subtle pb-2 font-semibold">{group.name}</h2>{group.items.map(line => <div key={line.id} className="flex justify-between gap-4 py-3 text-sm"><p>{line.name}</p><p className="shrink-0 tabular-nums">{formatBudgetMoney(lineTotal(line), proposal.currency)}</p></div>)}</section>)}<p className="rounded-xl bg-[#f1f6eb] p-4 text-xl font-semibold">Total · {formatBudgetMoney(proposalTotal(proposal), proposal.currency)}</p></> : invoice ? <><div className="flex justify-between gap-4 text-sm"><p>{invoice.title}</p><p className="font-semibold">{formatBudgetMoney(invoice.amount, invoice.currency)}</p></div><dl className="grid grid-cols-2 gap-4 rounded-xl bg-[#faf7ee] p-4 text-sm">{[["Issued", invoice.issuedOn], ["Due", invoice.dueOn || "On receipt"], ["Paid", formatBudgetMoney(invoicePaid(owner, invoice), invoice.currency)], ["Balance", formatBudgetMoney(Math.max(0, invoice.amount - invoicePaid(owner, invoice)), invoice.currency)]].map(([label, value]) => <div key={label}><dt className="text-xs text-text-tertiary">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>)}</dl><InvoicePaymentDetails accounts={profile.accounts} currency={invoice.currency} client /></> : null}<p className="text-xs leading-5 text-text-tertiary">Questions? Contact your planner to talk through this document.</p></article></main>;
}
