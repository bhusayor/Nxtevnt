"use client";

import { Button } from "@/components/ui/button";
import { budgetPaymentProgress } from "@/lib/budget-payment-rows";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { formatEventDate } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";
import type { AttentionItem } from "./attention-queue-items";

export function AttentionPaymentTable({ items, onOpen }: { items: AttentionItem[]; onOpen: (item: AttentionItem) => void }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[740px] text-left text-sm"><caption className="sr-only">Upcoming installments from your events’ budgets.</caption><thead className="border-b border-border-subtle bg-[#f8faf8] text-xs text-text-secondary"><tr>{["Item / vendor", "Event", "Installment due", "Balance", ""].map((title, index) => <th key={index} scope="col" className="px-4 py-3 font-medium">{title || <span className="sr-only">Payment action</span>}</th>)}</tr></thead><tbody className="divide-y divide-border-subtle">{items.map(item => {
    if (!item.budgetItem) return null;
    const progress = budgetPaymentProgress(item.budgetItem), currency = item.budgetItem.currency;
    return <tr key={item.id} className="hover:bg-[#fcfdfb]"><th scope="row" className="px-4 py-4"><span className="block font-semibold">{item.budgetItem.name}</span><span className="mt-1 block text-xs font-normal text-text-secondary">{item.budgetItem.vendor || "Vendor not added"}</span></th><td className="max-w-40 px-4 py-4 text-xs leading-5 text-text-secondary">{item.context}</td><td className="px-4 py-4"><strong className="block whitespace-nowrap font-semibold tabular-nums">{formatBudgetMoney(item.paymentAmount || 0, currency)}</strong><span className="mt-1 block text-xs text-text-secondary">{item.paymentLabel}</span><span className={cn("mt-1 block whitespace-nowrap text-xs", item.overdue ? "text-error" : "text-text-secondary")}>{item.overdue ? "Overdue" : "Due"} {item.filterDate ? formatEventDate(item.filterDate, { day: "numeric", month: "short", year: "numeric" }) : "—"}</span></td><td className="min-w-44 px-4 py-4"><span className="block whitespace-nowrap text-xs font-semibold tabular-nums">{formatBudgetMoney(progress.balance, currency)} left</span><div role="progressbar" aria-label={`Payment progress for ${item.budgetItem.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent} className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#f1e6d0]"><span className="block h-full rounded-full bg-[#c8a052]" style={{ width: `${progress.percent}%` }} /></div><span className="mt-1.5 block whitespace-nowrap text-[11px] text-text-tertiary">{formatBudgetMoney(progress.paid, currency)} / {formatBudgetMoney(progress.total, currency)} paid</span></td><td className="px-4 py-4"><Button type="button" size="sm" variant="outline" onClick={() => onOpen(item)}>Make payment</Button></td></tr>;
  })}</tbody></table></div>;
}
