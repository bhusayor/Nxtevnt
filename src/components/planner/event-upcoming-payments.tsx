"use client";

import { useState } from "react";
import { Wallet } from "@/components/ui/icons";
import { BudgetGroupBadge } from "@/components/planner/budget/budget-group-icon";
import { LogBudgetPayment } from "@/components/planner/budget/log-budget-payment";
import { OverviewDueDate, OverviewQueueHeader, overviewQueueMetadata, overviewQueueRow } from "@/components/planner/event-overview-queue";
import { Button } from "@/components/ui/button";
import { legacyBudgetGroups, legacyBudgetItems, formatBudgetMoney, useBudgetStore } from "@/lib/planner-budget";
import { dashboardPayments } from "@/lib/planner-dashboard";
import { formatShortEventDate, type PlannerEvent } from "@/lib/planner-events";

export function EventUpcomingPayments({ event, today }: { event: PlannerEvent; today: string }) {
  const store = useBudgetStore();
  const items = [...store.items, ...legacyBudgetItems([event], store)];
  const groups = new Map([...legacyBudgetGroups([event]), ...store.groups].map(group => [group.id, group.name]));
  const payments = dashboardPayments([event], items);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedPayment = payments.find(payment => payment.id === selectedId);
  const selected = items.find((item) => item.id === selectedPayment?.itemId && item.status !== "cancelled");
  return <section aria-labelledby="event-upcoming-payments" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white">
    <OverviewQueueHeader id="event-upcoming-payments" title="Next 3 payments" description="Record payments already made. No money is sent." action={{ label: "View payments", href: `/planner/events/${encodeURIComponent(event.id)}?section=budget&tab=payments` }} />
    {payments.length ? <ul className="divide-y divide-border-subtle">{payments.slice(0, 3).map((payment) => {
      const date = formatShortEventDate(payment.date);
      return <li key={payment.id} className={overviewQueueRow}>
        <button type="button" aria-label={`Open payment: ${payment.title}, due ${date}`} onClick={() => setSelectedId(payment.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left after:absolute after:inset-0 after:content-[''] hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-brand-primary">
          <BudgetGroupBadge name={groups.get(payment.groupId) ?? "Budget item"} />
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm font-semibold leading-5">{payment.title}</span>
            <span className={overviewQueueMetadata}>{payment.vendor || "Vendor not added"} · {formatBudgetMoney(payment.amount, payment.currency)}</span>
            <OverviewDueDate date={payment.date} today={today} />
          </span>
        </button>
        <Button type="button" variant="outline" size="sm" className="relative z-10 shrink-0" onClick={() => setSelectedId(payment.id)} aria-label={`Record payment: ${payment.title}, due ${date}`}>Record payment</Button>
      </li>;
    })}</ul> : <div className="flex min-h-64 flex-1 flex-col items-center justify-center gap-3 p-6 text-center"><Wallet className="size-7 text-text-tertiary" aria-hidden="true" /><p className="text-sm font-medium text-text-secondary">No upcoming payments</p><p className="max-w-xs text-xs leading-6 text-text-secondary">Add a due date or installment to any budget item to track its unpaid balance here.</p></div>}
    {selected && !event.cancelledAt && <LogBudgetPayment key={selectedPayment?.id} item={selected} initialAmount={selectedPayment?.amount} onClose={() => setSelectedId(null)} onSaved={() => setSelectedId(null)} />}
  </section>;
}
