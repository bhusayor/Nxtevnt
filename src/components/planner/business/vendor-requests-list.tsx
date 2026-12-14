"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { eventQuotesHref, quoteDay, quoteStatusLabels, requestQuoteId, type EventQuote } from "@/lib/event-quotes";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { formatEventDate } from "@/lib/planner-events";
import type { VendorQuoteRequest } from "@/lib/planner-vendor-requests";
import type { PlannerVendorReply } from "@/lib/planner-vendor-replies";
import { QuoteChannelTag } from "../budget/quote-channels";
import { BusinessBadge } from "./business-ui";

export function VendorRequestsList({ requests, replies, quotes, onReviewReply }: {
  requests: readonly VendorQuoteRequest[]; replies: readonly PlannerVendorReply[]; quotes?: ReadonlyMap<string, EventQuote>;
  onReviewReply?: (reply: PlannerVendorReply) => void;
}) {
  return <div className="space-y-3">{[...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(request => {
    const id = requestQuoteId(request.id);
    const quote = quotes?.get(id);
    const reply = quote?.reply ?? replies.filter(row => row.requestId === request.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    const state = quote?.status === "received" ? "Reply received" : quote ? quoteStatusLabels[quote.status]
      : reply?.decision === "accepted" ? "Booked" : reply?.decision === "declined" ? "Declined" : reply ? "Reply received" : "Awaiting quote";
    return <article key={request.id} className="rounded-xl border border-border-subtle bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="text-sm font-semibold">{request.vendor}</h3><Link href={eventQuotesHref(request.eventId, id)} className="mt-1 inline-block text-xs text-brand-primary hover:underline">{request.eventName} →</Link></div>
        <BusinessBadge tone={state === "Booked" ? "green" : state === "Declined" ? "neutral" : "gold"}>{state}</BusinessBadge>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">{request.services.map(service => <span key={service} className="rounded-full bg-[#f1f5ed] px-2.5 py-1 text-xs text-text-secondary">{service}</span>)}</div>
      <details className="mt-3 text-xs text-text-tertiary">
        <summary className="cursor-pointer">Request details · {formatEventDate(quoteDay(request.createdAt), { day: "numeric", month: "short", year: "numeric" })}</summary>
        <p className="mt-2 whitespace-pre-wrap leading-5">{request.notes || "No additional notes."}</p>
        <p className="mt-2">Event date: {request.eventDate ? formatEventDate(request.eventDate) : "To be confirmed"} · {request.currency}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Notification preferences">{request.methods.map(method => <QuoteChannelTag key={method} channel={method === "in-app" ? "In app" : method === "email" ? "Email" : "SMS"} />)}</div>
      </details>
      {quote?.price && <p className="mt-3 text-sm font-semibold">{formatBudgetMoney(quote.price.amount, quote.price.currency)}</p>}
      {reply && onReviewReply ? <Button size="sm" variant="outline" className="mt-3" onClick={() => onReviewReply(reply)}>Review quote</Button>
        : quotes ? <Link className={`${buttonVariants({ size: "sm", variant: "outline" })} mt-3`} href={eventQuotesHref(request.eventId, id)}>{reply || quote?.price ? "Review quote" : "Open request"}</Link>
        : null}
    </article>;
  })}</div>;
}
