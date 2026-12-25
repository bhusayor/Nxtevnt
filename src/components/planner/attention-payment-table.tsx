"use client";

import Image from "next/image";
import { ReceiptText } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/tooltip";
import { budgetPaymentProgress } from "@/lib/budget-payment-rows";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { formatShortEventDate } from "@/lib/planner-events";
import { useBusinessWorkspace } from "@/lib/planner-business-workspace";
import { vendorPresentation } from "@/lib/vendor-presentation";
import { localEventToday } from "@/lib/event-weather";
import { cn } from "@/lib/utils/cn";
import type { AttentionItem } from "./attention-queue-items";
import { AttentionEventCell, attentionCellClass, attentionHeadClass, attentionTableClass } from "./attention-table-cells";

export function AttentionPaymentTable({ items, onOpen }: { items: AttentionItem[]; onOpen: (item: AttentionItem) => void }) {
  const { vendors } = useBusinessWorkspace();
  const today = localEventToday();
  return <div className="relative overflow-x-auto"><table className={attentionTableClass} aria-label="Vendor payments">
    <colgroup><col className="w-[30%]" /><col className="w-[22%]" /><col className="w-[17%]" /><col className="w-[25%]" /><col className="w-[6%]" /></colgroup>
    <caption className="sr-only">Outstanding vendor payments from your events’ budgets.</caption>
    <thead className={attentionHeadClass}><tr>{["Item & vendor", "Event", "Status", "Payment", ""].map((title, index) => <th key={index} scope="col" className="px-3 py-3 font-medium">{title || <span className="sr-only">Record payment</span>}</th>)}</tr></thead>
    <tbody className="divide-y divide-border-subtle">{items.map(item => {
      const budgetItem = item.budgetItem;
      if (!budgetItem) return null;
      const progress = budgetPaymentProgress(budgetItem), currency = budgetItem.currency;
      const vendor = vendors.find(vendor => vendor.name.trim().toLowerCase() === budgetItem.vendor.trim().toLowerCase());
      const logo = vendor ? vendorPresentation(vendor).logo : undefined;
      const colors = ["bg-[#e9def5] text-[#725191]", "bg-[#deedf7] text-[#386d90]", "bg-[#faeccd] text-[#8a651d]", "bg-[#e1efe7] text-[#366f50]"];
      const tone = colors[Array.from(budgetItem.vendor).reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % colors.length];
      return <tr key={item.id} className="h-[76px] hover:bg-[#fcfdfb]">
        <th scope="row" className={attentionCellClass}><div className="flex items-center gap-2.5"><span className={cn("flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold", tone)}>{logo ? <Image src={logo} alt="" width={36} height={36} unoptimized className="size-9 object-contain" /> : budgetItem.vendor.trim().slice(0, 1).toUpperCase() || "V"}</span><span className="min-w-0"><span className="line-clamp-2 font-semibold leading-5">{budgetItem.name}</span><span className="mt-0.5 block truncate text-sm font-normal text-text-secondary">{budgetItem.vendor || "Vendor not added"}</span></span></div></th>
        <td className={attentionCellClass}><AttentionEventCell event={item.event} name={item.context} /></td>
        <td className={attentionCellClass}><span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", item.overdue ? "bg-error-soft text-error" : item.filterDate === today ? "bg-[#fff0d8] text-[#8a631e]" : "bg-[#eff2f3] text-[#65716e]")}>{item.overdue ? "Overdue" : item.filterDate === today ? "Due today" : "Due soon"}</span><p className={cn("mt-1 text-sm", item.overdue ? "text-error" : "text-text-secondary")}>{item.filterDate ? formatShortEventDate(item.filterDate) : "No due date"}</p></td>
        <td className={attentionCellClass}><strong className="block whitespace-nowrap font-semibold tabular-nums">Due {formatBudgetMoney(item.paymentAmount || 0, currency)}</strong><div role="progressbar" aria-label={`Payment progress for ${budgetItem.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent} className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#f1e6d0]"><span className="block h-full rounded-full bg-[#c8a052]" style={{ width: `${progress.percent}%` }} /></div><p className="mt-1.5 text-sm tabular-nums text-text-secondary">{formatBudgetMoney(progress.paid, currency)} of {formatBudgetMoney(progress.total, currency)} paid</p></td>
        <td className="py-2.5 pr-3"><Tooltip content="Record payment"><button type="button" aria-label={`Record payment for ${budgetItem.name}`} onClick={() => onOpen(item)} className="flex size-9 items-center justify-center rounded-lg border border-border-subtle text-brand-primary hover:bg-background-subtle"><ReceiptText className="size-5" /></button></Tooltip></td>
      </tr>;
    })}</tbody>
  </table></div>;
}
