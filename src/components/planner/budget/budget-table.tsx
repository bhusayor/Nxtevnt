"use client";

import { useRef, useState } from "react";
import { ActionMenu } from "@/components/ui/action-menu";
import { ChevronDown, ChevronRight, CircleDollarSign, FileText, MessageSquareText, Pencil, Plus, ReceiptText, StickyNote, Trash2 } from "@/components/ui/icons";
import { BudgetGroupBadge } from "./budget-group-icon";
import { BudgetQuickAdd, type QuickBudgetDraft } from "./budget-quick-add";
import { BookingStatusButton, BudgetStatusBadge } from "./budget-status-badges";
import { formatBudgetMoney, itemBalance, paymentStatus, type BudgetGroup, type BudgetItem, type VendorStatus } from "@/lib/planner-budget";
import type { PlannerEvent } from "@/lib/planner-events";

type Props = { groups: BudgetGroup[]; items: BudgetItem[]; events: readonly PlannerEvent[]; currency: string; portfolio: boolean; expanded: Set<string>; onToggle: (id: string) => void; onAddItem: (group: BudgetGroup, draft?: QuickBudgetDraft) => void; onQuickAdd: (group: BudgetGroup, draft: QuickBudgetDraft) => string | undefined; onChangeBooking: (item: BudgetItem, status: VendorStatus) => void; onLogPayment: (item: BudgetItem) => void; onViewItem: (item: BudgetItem) => void; onEditItem: (item: BudgetItem) => void; onDeleteItem: (item: BudgetItem) => void; onRequestQuote?: (item:BudgetItem)=>void; getQuotesHref?: (item:BudgetItem)=>string; onViewPayments?: (item:BudgetItem)=>void; onDiscussItem?: (item:BudgetItem)=>void; waitingCounts?:ReadonlyMap<string,number> };

function ItemActions({item,onViewItem,onEditItem,onDeleteItem,onRequestQuote,getQuotesHref,onViewPayments,onDiscussItem,waitingCounts}: Pick<Props,"onViewItem"|"onEditItem"|"onDeleteItem"|"onRequestQuote"|"getQuotesHref"|"onViewPayments"|"onDiscussItem"|"waitingCounts"> & {item:BudgetItem}) {
 const waiting=waitingCounts?.get(item.id)||0;
 return <ActionMenu label={`Actions for ${item.name}`} items={[
 ...(onRequestQuote?[{label:"Request a quote",icon:<Plus/>,disabled:item.vendorStatus==="booked"||item.status==="cancelled",onSelect:()=>onRequestQuote(item)}]:[]),
 ...(getQuotesHref?[{label:`View quotes${waiting?` (${waiting} waiting)`:""}`,icon:<FileText/>,href:getQuotesHref(item)}]:[]),
 {label:"View payments",icon:<ReceiptText/>,onSelect:()=>onViewPayments?onViewPayments(item):onViewItem(item)},
 {label:"Edit item",icon:<Pencil/>,onSelect:()=>onEditItem(item)},
 ...(onDiscussItem?[{label:"Discuss with client",icon:<MessageSquareText/>,onSelect:()=>onDiscussItem(item)}]:[]),
 {label:"Delete item",icon:<Trash2/>,destructive:true,onSelect:()=>onDeleteItem(item)},
 ]}/>;
}
function VendorCell({ item, onRequestQuote, waitingCounts, onChangeBooking }: Pick<Props, "onRequestQuote" | "waitingCounts" | "onChangeBooking"> & { item: BudgetItem }) {
  const waiting = waitingCounts?.get(item.id) || 0;
  const canRequest = onRequestQuote && item.vendorStatus !== "booked" && item.status !== "cancelled";
  const sourcing = item.vendorStatus === "sourcing" || waiting > 0;
  return <div className="space-y-1">
    {canRequest ? <button type="button" onClick={() => onRequestQuote(item)} title={waiting ? `Waiting on ${waiting} ${waiting === 1 ? "vendor" : "vendors"} for a quote` : "Ask vendors for this item"} className="inline-flex min-h-9 w-44 items-center justify-center gap-1 whitespace-nowrap rounded-full border border-dashed border-[#a8c6b2] px-2.5 text-sm font-medium text-brand-primary hover:bg-[#f1f8f3]"><Plus className="size-3.5" aria-hidden="true" />{sourcing ? "Ask more vendors" : "Request a quote"}</button> : <p className="max-w-48 truncate text-sm text-text-secondary" title={item.vendor}>{item.vendor || "No vendor"}</p>}
    <div className="flex items-center gap-2"><BookingStatusButton name={item.name} status={waiting && item.vendorStatus !== "booked" ? "sourcing" : item.vendorStatus} onStatusChange={status => onChangeBooking(item, status)} />{canRequest && item.vendor.trim() && <span className="max-w-24 truncate text-xs text-text-secondary" title={item.vendor}>{item.vendor}</span>}</div>
  </div>;
}

function PaymentCell({ item, onLogPayment }: { item: BudgetItem; onLogPayment: Props["onLogPayment"] }) {
  return <div className="flex items-center gap-1.5"><BudgetStatusBadge status={paymentStatus(item)} />{itemBalance(item) > 0 && item.status !== "cancelled" && <button type="button" onClick={() => onLogPayment(item)} aria-label={`Record payment for ${item.name}`} title={`Record payment for ${item.name}`} className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-transparent text-brand-primary transition-[opacity,background-color,border-color] hover:border-[#d4e5d8] hover:bg-[#edf5ef] focus-visible:border-brand-primary focus-visible:bg-[#edf5ef] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-primary md:opacity-0 md:group-hover/payment-row:opacity-100 md:group-focus-within/payment-row:opacity-100"><CircleDollarSign className="size-[18px]" aria-hidden="true" /></button>}</div>;
}

export function BudgetTable(props: Props) {
  const { groups, items, events, currency, portfolio, expanded, onToggle, onAddItem, onQuickAdd, onLogPayment, onViewItem } = props;
  const [drafts, setDrafts] = useState<Record<string, QuickBudgetDraft>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submittedDrafts = useRef(new WeakSet<QuickBudgetDraft>());
  const eventNames = new Map(events.map((event) => [event.id, event.name]));
  function changeDraft(id: string, draft?: QuickBudgetDraft) {
    setDrafts((current) => { const next = { ...current }; if (draft) next[id] = draft; else delete next[id]; return next; });
    setErrors((current) => ({ ...current, [id]: "" }));
  }
  function quickAdd(group: BudgetGroup) {
    const draft = drafts[group.id];
    if (!draft || submittedDrafts.current.has(draft)) return;
    submittedDrafts.current.add(draft);
    const error = onQuickAdd(group, draft);
    if (error) { submittedDrafts.current.delete(draft); setErrors((current) => ({ ...current, [group.id]: error })); }
    else changeDraft(group.id);
  }
  const quickRow = (group: BudgetGroup) => <BudgetQuickAdd guestCount={events.find((event) => event.id === group.eventId)?.guestCount} groupName={group.name} currency={group.currency} draft={drafts[group.id]} error={errors[group.id]} onChange={(draft) => changeDraft(group.id, draft)} onSave={() => quickAdd(group)} onDetails={() => { onAddItem(group, drafts[group.id]); changeDraft(group.id); }} />;
  const count = (group: BudgetGroup, groupItems: BudgetItem[]) => <>{groupItems.length} {groupItems.length === 1 ? "item" : "items"}{portfolio ? ` · ${eventNames.get(group.eventId ?? "") ?? "General"}` : ""}</>;

  return <div className="overflow-hidden rounded-xl border border-border-subtle bg-white">
    <div className="hidden overflow-x-auto md:block"><table className="planner-data-table w-full min-w-[1040px] border-collapse text-left text-sm"><thead className="border-b border-border-subtle bg-[#fafbfa] text-sm font-semibold uppercase tracking-[0.08em] text-text-tertiary"><tr><th className="min-w-56 px-4 py-3">Budget item</th><th className="min-w-52 px-3 py-3">Vendor</th>{["Budgeted", "Invoiced", "Paid", "Balance"].map((label) => <th key={label} className="px-3 py-3 text-right">{label}</th>)}<th className="min-w-36 px-3 py-3">Payment status</th><th className="w-12 px-2 py-3">Actions</th></tr></thead>
      {groups.map((group) => {
        const groupItems = items.filter((item) => item.groupId === group.id);
        const open = expanded.has(group.id);
        return <tbody key={group.id} className="border-b border-border-subtle last:border-b-0"><tr className="bg-[#f8faf8]"><td className="px-4 py-3"><button type="button" onClick={() => onToggle(group.id)} aria-expanded={open} className="flex items-center gap-2 text-left font-semibold text-text-primary">{open ? <ChevronDown className="size-4 shrink-0 text-text-tertiary" /> : <ChevronRight className="size-4 shrink-0 text-text-tertiary" />}<BudgetGroupBadge name={group.name} className="size-7 rounded-md [&>svg]:size-3.5" /><span>{group.name}<span className="mt-0.5 block text-sm font-normal text-text-tertiary">{count(group, groupItems)}</span></span></button></td><td className="px-3 py-3 text-text-tertiary">—</td>{["budgeted", "invoiced", "paid", "balance"].map((field) => <td key={field} className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums">{formatBudgetMoney(groupItems.reduce((sum, item) => sum + (field === "balance" ? itemBalance(item) : item[field as "budgeted" | "invoiced" | "paid"]), 0), currency)}</td>)}<td colSpan={2} /></tr>
          {open && <>{groupItems.map((item) => <tr key={item.id} className="group/payment-row border-t border-border-subtle transition-colors hover:bg-[#fcfdfc]"><td className="max-w-72 px-4 py-3 pl-11"><button type="button" onClick={() => onViewItem(item)} className="max-w-full break-words text-left font-semibold leading-5 hover:text-brand-primary hover:underline">{item.name}</button>{item.notes.trim() && <span className="mt-1 flex items-start gap-1 text-sm leading-5 text-text-secondary" title={item.notes}><StickyNote className="mt-1 size-3 shrink-0" aria-hidden="true" /><span className="line-clamp-2 break-words">{item.notes}</span></span>}{item.attachments.length > 0 && <span className="mt-1 flex items-center gap-1 text-sm text-text-tertiary"><FileText className="size-3" aria-hidden="true" />{item.attachments.length} {item.attachments.length === 1 ? "document" : "documents"}</span>}</td><td className="px-3 py-3"><VendorCell {...props} item={item} /></td>{["budgeted", "invoiced", "paid", "balance"].map((field) => <td key={field} className="whitespace-nowrap px-3 py-3 text-right tabular-nums">{formatBudgetMoney(field === "balance" ? itemBalance(item) : item[field as "budgeted" | "invoiced" | "paid"], currency)}</td>)}<td className="px-3 py-3"><PaymentCell item={item} onLogPayment={onLogPayment} /></td><td className="px-2 py-2"><ItemActions {...props} item={item} /></td></tr>)}<tr className="border-t border-dashed border-border-subtle bg-[#fcfdfc]"><td colSpan={8} className="px-4 py-0 pl-11">{quickRow(group)}</td></tr></>}
        </tbody>;
      })}
    </table></div>
    <div className="divide-y divide-border-subtle md:hidden">{groups.map((group) => {
      const groupItems = items.filter((item) => item.groupId === group.id);
      const open = expanded.has(group.id);
      return <section key={group.id}><button type="button" onClick={() => onToggle(group.id)} aria-expanded={open} className="flex min-h-16 w-full items-center gap-2 bg-[#f8faf8] px-4 py-3 text-left">{open ? <ChevronDown className="size-4 shrink-0 text-text-tertiary" /> : <ChevronRight className="size-4 shrink-0 text-text-tertiary" />}<BudgetGroupBadge name={group.name} /><span className="min-w-0"><span className="block text-sm font-semibold">{group.name}</span><span className="text-sm text-text-tertiary">{count(group, groupItems)}</span></span></button>{open && <div className="divide-y divide-border-subtle">{groupItems.map((item) => <article key={item.id} className="group/payment-row p-4"><div className="flex items-start gap-2"><div className="min-w-0 flex-1"><button type="button" onClick={() => onViewItem(item)} className="break-words text-left text-sm font-semibold hover:text-brand-primary">{item.name}</button><div className="mt-2"><VendorCell {...props} item={item} /></div></div><ItemActions {...props} item={item} /></div>{item.notes.trim() && <p className="mt-2 line-clamp-2 break-words text-sm leading-5 text-text-secondary"><StickyNote className="mr-1 inline size-3.5" aria-hidden="true" />{item.notes}</p>}<div className="mt-3 flex flex-wrap items-center justify-between gap-3"><PaymentCell item={item} onLogPayment={onLogPayment} /></div><dl className="mt-4 grid grid-cols-2 gap-3 text-sm">{["budgeted", "invoiced", "paid", "balance"].map((field) => <div key={field}><dt className="capitalize text-text-tertiary">{field}</dt><dd className="mt-1 break-words font-semibold tabular-nums">{formatBudgetMoney(field === "balance" ? itemBalance(item) : item[field as "budgeted" | "invoiced" | "paid"], currency)}</dd></div>)}</dl><div className="mt-3 flex flex-wrap items-center justify-between gap-2">{item.attachments.length > 0 && <span className="inline-flex items-center gap-1 text-sm text-text-tertiary"><FileText className="size-3" aria-hidden="true" />{item.attachments.length} files</span>}<button type="button" onClick={() => onViewItem(item)} className="min-h-9 text-sm font-semibold text-brand-primary hover:underline">View details</button></div></article>)}<div className="px-4 py-0">{quickRow(group)}</div></div>}</section>;
    })}</div>
  </div>;
}
