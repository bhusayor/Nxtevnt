"use client";

import { ChevronRight, ClipboardCheck, MessageCircleReply, MessageSquareText, Wallet } from "@/components/ui/icons";
import { cn } from "@/lib/utils/cn";
import type { AttentionItem, AttentionTab } from "./attention-queue-items";
import { InquiryRow } from "./inquiry-row";

export function AttentionActionRow({ item, tab, onOpen }: { item: AttentionItem; tab: AttentionTab; onOpen: (item: AttentionItem) => void }) {
  if (tab === "inquiries" && item.inquiry) return <InquiryRow inquiry={item.inquiry} onOpen={() => onOpen(item)} />;
  const Icon = tab === "tasks" ? ClipboardCheck : tab === "payments" ? Wallet : tab === "vendors" ? MessageCircleReply : MessageSquareText;
  const tone = tab === "tasks" ? "bg-[#f2eef8] text-[#80669a]" : tab === "payments" ? "bg-[#fcf2e3] text-[#976e38]" : "bg-[#edf4fa] text-[#4c7696]";
  return <button type="button" onClick={() => onOpen(item)} aria-label={`${tab === "tasks" ? "Open task" : "View and respond"}: ${item.title}`} className="flex min-h-24 w-full items-center gap-3 rounded-xl px-2 py-4 text-left transition-colors hover:bg-[#f7faf8] focus-visible:-outline-offset-2">
    <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", tone)}><Icon weight="duotone" className="size-5" aria-hidden="true" /></span>
    <span className="min-w-0 flex-1"><span className="block text-sm font-semibold leading-5">{item.title}</span><span className="mt-1 block text-sm leading-5 text-text-secondary">{item.context}</span><span className={cn("mt-1 block text-xs leading-5", item.overdue ? "font-medium text-error" : "text-text-secondary")}>{item.detail}</span>{item.task && <span className="mt-1.5 block text-xs text-text-secondary">Assigned to <span className="font-medium text-text-primary">{item.task.assignee || "Unassigned"}</span></span>}</span>
    {tab !== "tasks" && <span className="hidden shrink-0 text-xs font-semibold text-brand-primary sm:block">View and respond</span>}<ChevronRight className="size-4 shrink-0 text-text-tertiary" aria-hidden="true" />
  </button>;
}
