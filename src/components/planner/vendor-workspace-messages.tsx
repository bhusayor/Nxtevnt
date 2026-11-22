"use client";

import { usePlannerVendorReplies } from "@/lib/planner-vendor-replies";
import { VendorQuoteInbox } from "./business/vendor-quote-inbox";
import { cn } from "@/lib/utils/cn";

export function VendorWorkspaceMessages() {
  const replies = usePlannerVendorReplies();
  const messages = replies.flatMap(reply => (reply.plannerMessages ?? []).map(message => ({ ...message, vendor: reply.vendor, subject: reply.subject }))).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!messages.length) return <VendorQuoteInbox />;
  return <><VendorQuoteInbox /><section className="mx-auto mb-6 max-w-5xl space-y-3"><h2 className="text-lg font-semibold">Messages from your planner</h2>{messages.map(message => <article key={message.id} className="rounded-2xl border border-border-subtle bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{message.vendor} · {message.subject}</h3><span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", message.kind === "accepted" ? "bg-success-soft text-success" : message.kind === "declined" ? "bg-error-soft text-error" : "bg-info-soft text-info")}>{message.kind === "accepted" ? "Booking confirmed" : message.kind === "declined" ? "Quote declined" : "New message"}</span></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-text-secondary">{message.body}</p><time dateTime={message.createdAt} className="mt-3 block text-xs text-text-tertiary">{new Date(message.createdAt).toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</time></article>)}</section></>;
}
