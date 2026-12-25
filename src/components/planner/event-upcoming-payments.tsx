"use client";

import { useState } from "react";
import { ReceiptText, Wallet } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/tooltip";
import { BudgetGroupBadge } from "@/components/planner/budget/budget-group-icon";
import { LogBudgetPayment } from "@/components/planner/budget/log-budget-payment";
import { OverviewDueDate, OverviewQueueFooter, OverviewQueueHeader, overviewQueueMetadata, overviewQueueRow } from "@/components/planner/event-overview-queue";
import { legacyBudgetGroups, legacyBudgetItems, formatBudgetMoney, useBudgetStore } from "@/lib/planner-budget";
import { dashboardPayments } from "@/lib/planner-dashboard";
import { formatShortEventDate, type PlannerEvent } from "@/lib/planner-events";

export function EventUpcomingPayments({ event, today }: { event: PlannerEvent; today: string }) {
  const store = useBudgetStore();
  const items = [...store.items, ...legacyBudgetItems([event], store)];
  const groups = new Map([...legacyBudgetGroups([event]), ...store.groups].map(group => [group.id, group.name]));
  const payments = dashboardPayments([event], items);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const selectedPayment = payments.find(payment => payment.id === selectedId);
  const selected = items.find(item => item.id === selectedPayment?.itemId && item.status !== "cancelled");
  return <section aria-labelledby="event-upcoming-payments" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white">
    <OverviewQueueHeader id="event-upcoming-payments" title="Next 3 payments" icon={Wallet} tone="amber" />
    {payments.length ? <ul className="divide-y divide-border-subtle px-1">{payments.slice(0, 3).map(payment => <li key={payment.id} className={overviewQueueRow}>
      <BudgetGroupBadge name={groups.get(payment.groupId) ?? "Budget item"} className="size-9" />
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold leading-5" title={payment.title}>{payment.title}</p><p className={overviewQueueMetadata} title={payment.vendor}><OverviewDueDate date={payment.date} today={today} /> · {payment.vendor || "Vendor not added"}</p></div>
      <span className="shrink-0 text-base font-semibold tabular-nums">{formatBudgetMoney(payment.amount, payment.currency)}</span>
      <Tooltip content="Record payment"><button type="button" aria-label={`Record payment: ${payment.title}, due ${formatShortEventDate(payment.date)}`} onClick={() => { setNotice(""); setSelectedId(payment.id); }} className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle text-text-primary hover:bg-[#fdf8ef] focus-visible:outline-2 focus-visible:outline-brand-primary"><ReceiptText className="size-5" /></button></Tooltip>
    </li>)}</ul> : <div className="flex min-h-48 flex-1 flex-col items-center justify-center gap-3 p-6 text-center"><Wallet className="size-7 text-text-tertiary" aria-hidden="true" /><p className="text-sm font-medium text-text-secondary">No upcoming payments</p></div>}
    {notice && <p role="status" className="px-5 py-2 text-sm text-brand-primary">{notice}</p>}
    <OverviewQueueFooter label={`View all ${payments.length} ${payments.length === 1 ? "payment" : "payments"}`} href={`/planner/events/${encodeURIComponent(event.id)}?section=budget&tab=payments`} tone="amber" />
    {selected && !event.cancelledAt && <LogBudgetPayment key={selectedPayment?.id} item={selected} initialAmount={selectedPayment?.amount} initialPath="record" onClose={() => setSelectedId(null)} onSaved={() => { setSelectedId(null); setNotice("Payment recorded."); }} />}
  </section>;
}
