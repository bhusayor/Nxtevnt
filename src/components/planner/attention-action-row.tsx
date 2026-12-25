"use client";

import { CalendarDays, Clock3, Paperclip } from "@/components/ui/icons";
import { formatShortEventDate } from "@/lib/planner-events";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { useBusinessWorkspace } from "@/lib/planner-business-workspace";
import { vendorMessageLinks } from "@/lib/planner-vendor-replies";
import type { AttentionItem, AttentionTab } from "./attention-queue-items";
import { InquiryRow } from "./inquiry-row";
import { AttentionContactActions } from "./attention-contact-actions";

export function AttentionActionRow({ item, tab, onOpen }: { item: AttentionItem; tab: AttentionTab; onOpen: (item: AttentionItem) => void }) {
  const { vendors } = useBusinessWorkspace();
  if (tab === "inquiries" && item.inquiry) return <InquiryRow inquiry={item.inquiry} onOpen={() => onOpen(item)} />;
  const reply = item.vendorReply;
  if (!reply) return null;
  const vendor = vendors.find(vendor => vendor.name.trim().toLowerCase() === reply.vendor.trim().toLowerCase());
  const contact = vendorMessageLinks({ email: reply.email || vendor?.email || "", phone: reply.phone || vendor?.phone || "", whatsapp: "" }, "", `Re: ${reply.subject}`);
  const declined = reply.acceptedRequest === false || reply.decision === "declined";
  return <article className="flex h-[72px] min-w-0 items-center gap-3 px-3">
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e9def5] text-sm font-semibold text-[#705388]" aria-hidden="true">{reply.vendor.trim().slice(0, 1).toUpperCase()}</span>
    <div className="min-w-0 flex-1"><div className="flex items-center gap-2 overflow-hidden">
      <span className="max-w-[40%] shrink-0 truncate font-semibold" title={reply.vendor}>{reply.vendor}</span><span className="truncate rounded-full bg-[#f0f3f4] px-2 py-0.5 text-xs text-text-secondary">{reply.category || reply.requestedService || reply.subject}</span>
      {declined ? <span className="shrink-0 rounded-full bg-[#eef0f2] px-2 py-0.5 text-xs text-text-secondary">Declined</span> : reply.quotedAmount !== undefined && <span className="shrink-0 rounded-full bg-[#e8f5ec] px-2 py-0.5 text-xs text-[#2d7854]">Quote {formatBudgetMoney(reply.quotedAmount, reply.quotedCurrency || item.event?.currency || "NGN")}</span>}
      {!!reply.attachments?.length && <span className="inline-flex items-center gap-1 text-xs text-text-secondary" aria-label={`${reply.attachments.length} attachments`}><Paperclip className="size-3.5" />{reply.attachments.length}</span>}
    </div><div className="mt-1 flex gap-3 overflow-hidden whitespace-nowrap text-sm text-text-secondary"><span className="min-w-0 truncate" title={item.event?.name}>{item.event?.name || item.context}</span>{(reply.requestedEventDate || item.event?.date) && <span className="inline-flex shrink-0 items-center gap-1"><CalendarDays className="size-3.5" />{formatShortEventDate(reply.requestedEventDate || item.event!.date)}</span>}<span className="inline-flex shrink-0 items-center gap-1"><Clock3 className="size-3.5" />Received {formatShortEventDate(reply.createdAt.slice(0, 10))}</span></div></div>
    <AttentionContactActions name={reply.vendor} links={{ whatsapp: contact.WhatsApp, email: contact.Email }} kind="reply" onOpen={() => onOpen(item)} />
  </article>;
}
