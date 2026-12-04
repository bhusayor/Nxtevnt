"use client";

import Link from "next/link";
import { assembleEventQuotes, eventQuotesHref, isArchivedQuote, quoteChannelFrom, quoteValue, replyQuoteId } from "@/lib/event-quotes";

import { useEffect, useRef, useState, type FormEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CalendarDays, CheckCircle2, FileText, LockSimple, MapPin, MessageSquareText, Wallet, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { BudgetAmountInput, budgetAmountValue, formatBudgetAmountInput } from "./budget/budget-amount-input";
import { QuoteChannelTag, QuoteContactPills } from "./budget/quote-channels";
import type { PlannerEvent } from "@/lib/planner-events";
import { formatEventDate } from "@/lib/planner-events";
import { budgetToday, formatBudgetMoney, isBooked, type BudgetGroup, type BudgetItem } from "@/lib/planner-budget";
import { usePlannerVendorReplies, type PlannerVendorReply } from "@/lib/planner-vendor-replies";
import { useVendorRequests } from "@/lib/planner-vendor-requests";
import { useSavedEventQuotes } from "@/lib/event-quote-store";
import type { VendorQuoteDestination } from "@/lib/vendor-quote-budget";

const draftKey = (id: string) => `nxtevnt.planner.vendor-reply-draft.${id}`;
const safeQuoteUrl = (value: string | undefined) => value && /^\/quotes\/[\w./-]+\.pdf$/.test(value) && !value.includes("..") ? value : null;

type Props = {
  reply: PlannerVendorReply | null; event?: PlannerEvent; groups?: BudgetGroup[]; items?: BudgetItem[];
  error: string; onClose: () => void; onDecline: () => void; onSendMessage: (body: string) => void; onAddQuote?: (destination: VendorQuoteDestination, replace: boolean) => void;
};

export function VendorReplyDialog(props: Props) {
  if (!props.reply) return null;
  return <VendorReplyContent key={props.reply.id} {...props} reply={props.reply} />;
}

function VendorReplyContent({ reply, event, groups = [], items = [], error, onClose, onDecline, onSendMessage, onAddQuote }: Omit<Props, "reply"> & { reply: PlannerVendorReply }) {
  const [draft, setDraft] = useState(() => { try { return typeof window === "undefined" ? "" : window.localStorage.getItem(draftKey(reply.id)) ?? ""; } catch { return ""; } });
  const [draftNotice, setDraftNotice] = useState("");
  const saved = useSavedEventQuotes();
  const requests = useVendorRequests();
  const replies = usePlannerVendorReplies();
  const currency = event?.currency || "NGN";
  const linkedQuote = event && assembleEventQuotes(event, items, saved, requests, replies.some(row => row.id === reply.id) ? replies : [...replies, reply], budgetToday()).find(row => row.id === replyQuoteId(reply));
  const linkedItem = linkedQuote?.item;
  const livePrice = quoteValue(linkedQuote?.price, currency);
  const [amount, setAmount] = useState(livePrice !== undefined ? formatBudgetAmountInput(String(livePrice)) : "");
  const [groupId, setGroupId] = useState(() => linkedItem?.groupId ?? ((/floral|styling|decor/i.test(reply.category || reply.subject) ? groups.find(group => /decor|floral|styling/i.test(group.name))?.id : undefined) ?? groups[0]?.id ?? "new"));
  const [groupName, setGroupName] = useState("");
  const [itemId, setItemId] = useState(linkedItem?.id ?? "new");
  const [itemName, setItemName] = useState(reply.requestedService || reply.subject);
  const [quoteError, setQuoteError] = useState("");
  const [declining, setDeclining] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const messageInput = useRef<HTMLTextAreaElement>(null);
  const declinePanel = useRef<HTMLElement>(null);
  useEffect(() => { if (declining) declinePanel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [declining]);
  const selectedItems = items.filter(item => item.groupId === groupId && item.eventId === event?.id && item.status !== "cancelled").toSorted((a, b) => Number(isBooked(a)) - Number(isBooked(b)) || a.name.localeCompare(b.name));
  const selectedItem = selectedItems.find(item => item.id === itemId);
  const replacing = Boolean(selectedItem && isBooked(selectedItem));
  const control = "h-11 min-w-0 text-base sm:text-sm";
  const quotedAmount = budgetAmountValue(amount);
  const canBook = !!(event && onAddQuote && linkedQuote
    && (!linkedQuote.price || livePrice !== undefined)
    && !isArchivedQuote(linkedQuote) && linkedQuote.status !== "booked" && !linkedQuote.reply?.decision);
  const received = Number.isFinite(Date.parse(reply.createdAt)) ? formatEventDate(reply.createdAt.slice(0, 10), { day: "numeric", month: "short", year: "numeric" }) : "Date not provided";
  const requestedDate = reply.requestedEventDate && Number.isFinite(Date.parse(reply.requestedEventDate)) ? formatEventDate(reply.requestedEventDate, { day: "numeric", month: "short", year: "numeric" }) : event?.date ? formatEventDate(event.date, { day: "numeric", month: "short", year: "numeric" }) : "Not provided";

  function saveDraft() {
    try { window.localStorage.setItem(draftKey(reply.id), draft.trim()); setDraftNotice("Draft saved in this browser."); }
    catch { setDraftNotice("Draft couldn’t be saved. Please try again."); }
  }
  function sendMessage() {
    try { onSendMessage(draft); setDraft(""); try { window.localStorage.removeItem(draftKey(reply.id)); } catch { /* Delivery succeeded; a saved draft can be cleared later. */ } setDraftNotice("Message delivered to the vendor’s workspace."); }
    catch (problem) { setDraftNotice(problem instanceof Error ? problem.message : "The message could not be sent."); }
  }
  function addQuote(eventForm: FormEvent<HTMLFormElement>) {
    eventForm.preventDefault(); setQuoteError("");
    try {
      if (!canBook || !onAddQuote) throw Error("Open this quote from the event to check its current price and status.");
      if (quotedAmount <= 0 || !Number.isFinite(quotedAmount)) throw Error("Enter a quoted amount above zero.");
      if (groupId === "new" && !groupName.trim()) throw Error("Give the new budget group a name.");
      if (itemId === "new" && !itemName.trim()) throw Error("Give the new budget item a name.");
      if (!confirm) { setConfirm(true); return; }
      onAddQuote({ groupId, groupName, itemId, itemName, amount: quotedAmount }, replacing);
    } catch (problem) { setConfirm(false); setQuoteError(problem instanceof Error ? problem.message : "The quote couldn’t be added to the budget."); }
  }

  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" /><Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[88dvh] w-[calc(100vw-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-2xl">
    <header className="flex shrink-0 items-start gap-3 border-b border-border-subtle bg-[#f7faf8] px-5 py-4 sm:px-6"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#dfe9e4] text-sm font-semibold text-brand-primary" aria-hidden="true">{reply.vendor.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}</span><div className="min-w-0 flex-1"><p className="text-xs text-text-secondary">Vendor reply · Received {received}</p><Dialog.Title className="mt-1 break-words text-lg font-semibold tracking-tight">{reply.vendor}</Dialog.Title><Dialog.Description className="mt-0.5 break-words text-sm text-text-secondary">{reply.category || reply.subject}</Dialog.Description></div><Dialog.Close aria-label="Close vendor reply" className="flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-white"><X className="size-4" aria-hidden="true" /></Dialog.Close></header>
    <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 [scrollbar-gutter:stable]">
      {event && <Link href={eventQuotesHref(event.id, replyQuoteId(reply))} className="mb-5 inline-block text-sm font-semibold text-brand-primary hover:underline" onClick={onClose}>Open in event quotes →</Link>}
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2"><div><dt className="flex items-center gap-2 text-xs text-text-secondary"><CalendarDays className="size-4 text-brand-primary" aria-hidden="true" />Event</dt><dd className="mt-1 text-sm font-semibold">{event?.name || "Event not available"}</dd></div><div><dt className="flex items-center gap-2 text-xs text-text-secondary"><MessageSquareText className="size-4 text-brand-primary" aria-hidden="true" />Came in via</dt><dd className="mt-1 text-sm font-medium">{reply.receivedVia ? <QuoteChannelTag channel={quoteChannelFrom(reply.receivedVia)} /> : "Vendor reply"}</dd></div><div><dt className="flex items-center gap-2 text-xs text-text-secondary"><CalendarDays className="size-4 text-brand-primary" aria-hidden="true" />Requested event date</dt><dd className="mt-1 text-sm font-medium">{requestedDate}</dd></div><div><dt className="flex items-center gap-2 text-xs text-text-secondary"><MapPin className="size-4 text-brand-primary" aria-hidden="true" />Requested service</dt><dd className="mt-1 text-sm font-medium">{reply.requestedService || reply.subject}</dd></div></dl>
      {(linkedQuote?.phone || linkedQuote?.email || reply.phone || reply.email) && <div className="mt-4 flex flex-wrap gap-2">
        <QuoteContactPills vendor={reply.vendor} phone={linkedQuote?.phone ?? reply.phone} email={linkedQuote?.email ?? reply.email} />
      </div>}
      {reply.originalRequest && <section className="mt-5 border-t border-border-subtle pt-4"><h3 className="text-sm font-semibold">Your original request</h3><p className="mt-2 whitespace-pre-wrap break-words border-l-2 border-border-default pl-4 text-sm leading-6 text-text-secondary">{reply.originalRequest}</p></section>}
      <section className="mt-5 rounded-xl border border-[#d7e8dd] bg-[#f1f7f3] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{reply.vendor}’s response</h3>{reply.acceptedRequest && <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#26865a]"><CheckCircle2 className="size-4" aria-hidden="true" />Accepted request</span>}</div><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6">{reply.message}</p>{reply.acceptedRequest && <p className="mt-2 text-xs text-text-secondary">Request accepted · booking and payment terms still to be agreed.</p>}</section>
      {Boolean(reply.attachments?.length) && <section className="mt-5"><h3 className="text-sm font-semibold">Attachments <span className="ml-1 font-normal text-text-tertiary">{reply.attachments!.length}</span></h3><ul className="mt-2 space-y-2">{reply.attachments!.map(file => <li key={file.id} className="flex items-center gap-3 rounded-xl border border-border-subtle px-3 py-3"><FileText className="size-5 shrink-0 text-[#4679a4]" aria-hidden="true" /><span className="min-w-0 flex-1 truncate text-sm font-medium" title={file.name}>{safeQuoteUrl(file.sourceUrl) ? <a href={safeQuoteUrl(file.sourceUrl)!} target="_blank" rel="noopener noreferrer" className="hover:text-brand-primary hover:underline">{file.name}</a> : file.name}</span><span className="shrink-0 text-xs text-text-tertiary">{Math.max(1, Math.round(file.size / 1024))} KB</span></li>)}</ul></section>}
      <section className="mt-5 border-t border-border-subtle pt-4"><label htmlFor="vendor-reply-draft" className="text-sm font-semibold">Your message</label><textarea ref={messageInput} id="vendor-reply-draft" value={draft} onChange={change => { setDraft(change.target.value); setDraftNotice(""); }} rows={3} maxLength={5000} placeholder={`Hi ${reply.vendor}, thanks for getting back to us…`} className="mt-2 min-h-24 w-full resize-y rounded-xl border border-border-default bg-white px-3 py-2.5 text-sm leading-6 outline-none placeholder:text-text-tertiary focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15" /><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p role="status" className="text-xs text-text-secondary">{draftNotice || "Your message will appear in the vendor’s workspace."}</p><div className="flex gap-2"><Button type="button" size="sm" variant="outline" disabled={!draft.trim()} onClick={saveDraft}>Save draft</Button><Button type="button" size="sm" disabled={!draft.trim()} onClick={sendMessage}>Send message</Button></div></div></section>
      <form id="accept-vendor-quote" onSubmit={addQuote} onChange={() => setConfirm(false)} className="mt-5 space-y-4 border-t border-border-subtle pt-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><Wallet className="size-5 text-brand-primary" aria-hidden="true" />Add quote to event budget</h3>
        <div className="grid min-w-0 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <BudgetAmountInput label="Quoted amount" className={control} value={amount} onChange={setAmount} />
          <Input label="Currency" value={currency} readOnly aria-label="Event currency" className={`${control} bg-background-subtle`} />
        </div>
        <p className="flex items-center gap-1.5 text-xs text-text-secondary"><LockSimple className="size-4" aria-hidden="true" />Currency matches the originating event.</p>
        <div className="grid min-w-0 items-start gap-3 sm:grid-cols-2">
          <Select label="Budget group" className={control} value={groupId} onValueChange={value => { setGroupId(value); setItemId("new"); setConfirm(false); }} options={[...groups.map(group => ({ value: group.id, label: group.name })), { value: "new", label: "Create a new group" }]} />
          <Select label="Budget item" className={control} value={itemId} onValueChange={value => { setItemId(value); setConfirm(false); }} options={[{ value: "new", label: "Create a new item" }, ...selectedItems.map(item => ({ value: item.id, label: item.name + (isBooked(item) ? " · Booked" : "") }))]} />
          {groupId === "new" && <Input label="New group name" className={control} value={groupName} onChange={change => setGroupName(change.target.value)} placeholder="e.g. Decor & Styling" maxLength={100} />}
          {itemId === "new" && <Input label="New item name" className={control} value={itemName} onChange={change => setItemName(change.target.value)} maxLength={120} placeholder="e.g. Reception florals & styling" />}
        </div>
        {selectedItem && <p className="text-xs text-text-secondary">Item budget {selectedItem.budgeted ? formatBudgetMoney(selectedItem.budgeted, currency) : "not set"}</p>}
        {quoteError && <p role="alert" className="text-sm text-error">{quoteError}</p>}
      </form>
      {declining && <section ref={declinePanel} className="mt-5 rounded-xl border border-error/20 bg-error-soft p-4"><p className="text-sm font-semibold text-error">Decline this quote?</p><p className="mt-1 text-xs leading-5 text-text-secondary">The vendor will receive a decline update in their workspace. This quote will leave your attention list.</p><div className="mt-3 flex justify-end gap-2"><Button type="button" size="sm" variant="outline" onClick={() => setDeclining(false)}>Keep quote</Button><Button type="button" size="sm" variant="destructive" onClick={onDecline}>Confirm decline</Button></div></section>}
      {error && <p role="alert" className="mt-4 text-sm text-error">{error}</p>}
    </div>
    {confirm && <aside className="shrink-0 border-t border-border-subtle bg-[#f4f7f5] px-5 py-3 sm:px-6">
      <p role="status" className="text-sm leading-6">{selectedItem?.name ?? itemName} will be marked Booked with {reply.vendor} at {formatBudgetMoney(quotedAmount, currency)}, the vendor will be added to the event, and other quotes for this item will move to Archived as Not chosen.{replacing && ` This replaces the booking with ${selectedItem?.vendor}.`}</p>
    </aside>}
    <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border-subtle bg-white px-5 py-3 sm:px-6"><Button type="button" variant="ghost" size="sm" className="text-error hover:bg-error-soft hover:text-error" onClick={() => setDeclining(true)}>Decline</Button><Button type="button" variant="outline" size="sm" onClick={() => { messageInput.current?.scrollIntoView({ block: "center", behavior: "smooth" }); messageInput.current?.focus(); }}>Send a message</Button>{confirm && <Button type="button" size="sm" variant="outline" onClick={() => setConfirm(false)}>Back</Button>}<Button type="submit" form="accept-vendor-quote" size="sm" disabled={!canBook}>{confirm ? "Accept and add to event" : "Review booking"}</Button></footer>
  </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
