"use client";

import { useState, type FormEvent } from "react";
import { Copy, Star } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { usePlannerProfile } from "@/lib/planner-business";
import { budgetToday, formatBudgetMoney } from "@/lib/planner-budget";
import { addEventQuoteEntry } from "@/lib/event-quote-store";
import { sampleQuoteCurrency } from "@/lib/event-quote-samples";
import { draftQuoteFollowUp, isArchivedQuote, quoteDay, quoteValue, waitingAge, type EventQuote, type QuoteChannel, type QuoteEntry } from "@/lib/event-quotes";
import type { PlannerEvent } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";
import { ServiceDialog } from "../guest-services/service-ui";
import { formatQuoteDeposit, panel, QuoteBudgetBar, quoteDate, QuoteFile, QuoteMoney, QuoteStatusBadge, QuoteValidity, type QuoteAction } from "./event-quote-display";
import { makeQuotePrice, priceDraft, QuotePriceFields, withQuoteAttachment, type PriceDraft } from "./event-quote-form";

import { QuoteChannelPicker, QuoteChannelTag, QuoteContactPills } from "./quote-channels";
import { budgetAmountValue } from "./budget-amount-input";

type ComposerKind = Exclude<QuoteEntry["kind"], "closed">;
type SaveNotice = (message: string, undo?: () => void) => void;

function QuoteContact({ quote, message }: { quote: EventQuote; message?: string }) {
  const [copy, setCopy] = useState("");
  return <div className="flex flex-wrap items-center gap-2">
    <QuoteContactPills vendor={quote.vendor} phone={quote.phone} email={quote.email} message={message} />
    {message && <Button type="button" variant="outline" size="sm" className="min-h-9 rounded-full"
      leadingIcon={<Copy className="size-4" aria-hidden="true" />} onClick={async () => {
        try { await navigator.clipboard.writeText(message); setCopy("Copied"); }
        catch { setCopy("Select and copy the draft."); }
      }}>Copy</Button>}
    {copy && <span role="status" className="text-sm text-text-secondary">{copy}</span>}
  </div>;
}

export function QuoteNudge({ event, quote, onClose, onSaved, onCloseRequest, covered, recordEntry }: {
  event: PlannerEvent; quote: EventQuote; onClose: () => void; onSaved: SaveNotice; onCloseRequest: () => void; covered?: boolean; recordEntry?:(entry:QuoteEntry)=>()=>void;
}) {
  const profile = usePlannerProfile();
  const [draft, setDraft] = useState(() => draftQuoteFollowUp(quote.vendor, quote.id.startsWith("manual-request:")?"the event":event.name, quote.item?.name || quote.request?.services.join(", ") || "your services", undefined, profile.nimiTone));
  const [channel, setChannel] = useState<QuoteChannel>("WhatsApp");
  const [error, setError] = useState("");
  function logFollowUp(e: FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    try {
      const now = new Date().toISOString();
      const entry:QuoteEntry={ id: crypto.randomUUID(), kind: "asked", at: now, body: draft.trim(), channel, nimi: true };
      const undo = recordEntry ? recordEntry(entry) : addEventQuoteEntry(event, quote, entry);
      onSaved("Follow-up recorded.", undo); onClose();
    } catch (problem) { setError(problem instanceof Error ? problem.message : "Couldn’t save the follow-up."); }
  }
  return <ServiceDialog title={`Nudge ${quote.vendor}`} description="Nimi prepared this draft. Send it yourself, then record the follow-up." covered={covered} onClose={onClose}>
    <form onSubmit={logFollowUp} className="space-y-4">
      <Textarea className="text-base sm:text-sm" label="Follow-up draft" rows={5} value={draft} maxLength={3000} onChange={e => setDraft(e.target.value)} />
      <QuoteContact quote={quote} message={draft} />
      <QuoteChannelPicker label="How you followed up" value={channel} onChange={setChannel} />
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2 border-t border-border-subtle pt-4"><Button type="button" variant="ghost" className="mr-auto" onClick={onCloseRequest}>Close request</Button><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!draft.trim()}>Record follow-up</Button></div>
    </form>
  </ServiceDialog>;
}

function QuoteComposer({ event, quote, kind, onClose, onSaved }: { event: PlannerEvent; quote: EventQuote; kind: ComposerKind; onClose: () => void; onSaved: SaveNotice }) {
  const currency = event.currency || "NGN";
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<string>();
  const [channel, setChannel] = useState<QuoteChannel>("WhatsApp");
  const [newPrice, setNewPrice] = useState(!quote.price);
  const [draft, setDraft] = useState<PriceDraft>(() => ({
    ...priceDraft(currency, quote.price), amount: "", validUntil: "", includes: "", deposit: "", attachments: undefined,
  }));
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const hasPrice = kind === "reply" && newPrice;
  const closesWait = kind === "reply" && Boolean(quote.waitingSince);
  const amount = draft.amount && budgetAmountValue(draft.amount) > 0 ? formatBudgetMoney(budgetAmountValue(draft.amount), draft.currency) : "";
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setError("");
    if (!body.trim() && !hasPrice) { setError("Add a short summary first."); return; }
    try {
      const price = hasPrice ? makeQuotePrice(draft, currency) : undefined;
      if ((price || closesWait) && !confirm) { setConfirm(true); return; }
      setSaving(true);
      let undo: (() => void) | undefined;
      const save = (recordedPrice?: typeof price) => {
        undo = addEventQuoteEntry(event, quote, {
          id: crypto.randomUUID(), kind, at: new Date().toISOString(), body: (message ?? body).trim(),
          channel: kind === "note" ? undefined : channel, nimi: message !== undefined, price: recordedPrice,
        });
      };
      if (price) await withQuoteAttachment(price, draft.file, save);
      else save();
      onSaved(price ? (quote.price ? "New price recorded." : "Quote received.") : kind === "asked" ? "Request recorded. Waiting for a reply." : kind === "note" ? "Private note added." : "Reply recorded.", undo);
      onClose();
    } catch (problem) { setConfirm(false); setError(problem instanceof Error ? problem.message : "Couldn’t record the update."); }
    finally { setSaving(false); }
  }
  const title = kind === "asked" ? "I asked" : kind === "reply" ? "They replied" : "Private note";
  if (confirm) return <form className={cn(panel, "space-y-4 border-l-4 border-l-brand-primary p-4 sm:p-5")} onSubmit={submit}>
    <h3 className="text-sm font-semibold">{hasPrice ? "Review the price" : "Record the reply?"}</h3>
    <p className="text-sm text-text-secondary">{hasPrice
      ? quote.price ? `Change the current price from ${formatBudgetMoney(quote.price.amount, quote.price.currency)} to ${amount} and keep both prices in the quote history.` : `Record ${amount} as the first price for ${quote.item?.name || quote.vendor}.`
      : `Add ${quote.vendor}’s reply to the history and mark the request as received.`}</p>
    <div className="flex justify-end gap-2">
      <Button type="button" variant="outline" disabled={saving} onClick={() => setConfirm(false)}>Back</Button>
      <Button type="submit" loading={saving}>{hasPrice ? "Confirm price" : "Confirm reply"}</Button>
    </div>
  </form>;
  return <form className={cn(panel, "space-y-4 p-4 sm:p-5")} onSubmit={submit}>
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{title}</h3>{kind === "asked" && <Button size="sm" variant="outline" type="button" disabled={!body.trim()} onClick={() => setMessage(draftQuoteFollowUp(quote.vendor, quote.id.startsWith("manual-request:")?"the event":event.name, quote.item?.name || "your quote", body))} leadingIcon={<Star className="size-4" />}>Draft it for me</Button>}</div>
    <Textarea className="text-base sm:text-sm" label={kind === "asked" ? "What you asked" : kind === "reply" ? (hasPrice && quote.price ? "What changed" : "What they said") : "Note for your team"} rows={3} maxLength={3000} value={body} onChange={e => { setBody(e.target.value); setMessage(undefined); }} />
    {kind !== "note" && <QuoteChannelPicker label={kind === "asked" ? "How you asked" : "How they replied"} value={channel} onChange={setChannel} />}
    {kind === "asked" && message !== undefined && <div className="space-y-3 rounded-xl border border-border-subtle bg-background-subtle p-3 sm:p-4">
      <Textarea label="Nimi’s draft" rows={5} maxLength={3200} value={message} onChange={e => setMessage(e.target.value)} />
      <QuoteContact quote={quote} message={message} />
      <Button type="button" variant="ghost" size="sm" onClick={() => setMessage(undefined)}>Use my original wording</Button>
    </div>}
    {kind === "reply" && <label className="flex min-h-10 items-center gap-2 text-sm font-semibold"><input type="checkbox" role="switch" checked={newPrice} onChange={e => { setNewPrice(e.target.checked); setConfirm(false); }} className="size-4 accent-brand-primary" />{quote.price ? "New price" : "Record their quote amount"}</label>}
    {hasPrice && <QuotePriceFields draft={draft} setDraft={next => { setDraft(next); setConfirm(false); }} currency={currency} budget={quote.item?.budgeted} previous={quote.price} />}
    {error && <p className="text-sm text-error" role="alert">{error}</p>}
    <div className="flex flex-wrap justify-end gap-2">
      <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
      <Button type="submit" loading={saving} disabled={message !== undefined && !message.trim()}>{hasPrice ? "Review price" : closesWait ? "Review reply" : "Save to history"}</Button>
    </div>
  </form>;
}

export function EventQuoteThread({ event, quote, onAction, onSaved, sample = false }: { event: PlannerEvent; quote: EventQuote; onAction: (action: QuoteAction) => void; onSaved: SaveNotice; sample?: boolean }) {
  const [composer, setComposer] = useState<ComposerKind | null>(null);
  const currency = sample ? sampleQuoteCurrency : event.currency || "NGN";
  const archived = isArchivedQuote(quote);
  const today = budgetToday();
  const entriesByDay = new Map<string, QuoteEntry[]>();
  for (const entry of quote.entries) {
    const day = quoteDay(entry.at);
    const entries = entriesByDay.get(day) ?? [];
    entries.push(entry);
    entriesByDay.set(day, entries);
  }
  const time = new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
  const previousByEntry = new Map<string, QuoteEntry["price"]>();
  let earlier: QuoteEntry["price"];
  for (const entry of quote.entries) {
    if (entry.price) { previousByEntry.set(entry.id, earlier); earlier = entry.price; }
  }
  return <div className="mx-auto max-w-5xl space-y-5">
    <header className={cn(panel, "grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,auto)] sm:p-6")}>
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <QuoteStatusBadge quote={quote} /><QuoteValidity quote={quote} today={today} />
          {!quote.price && quote.waitingSince && quote.status !== "booked" && !archived && <span className="rounded-full bg-[#fbf1da] px-2.5 py-1 text-sm font-semibold text-[#8a5b19]">{quote.status === "waiting" ? "Asked " : "Waiting for a reply · "}{waitingAge(quote.waitingSince, today).toLowerCase()}</span>}
        </div>
        {quote.email && <p className="text-sm text-text-secondary [overflow-wrap:anywhere]">{quote.email}</p>}
        {quote.phone && <p className="text-sm text-text-secondary">{quote.phone}</p>}
        {!sample && <QuoteContact quote={quote} />}
      </div>
      <div className="space-y-3 rounded-xl bg-[#f7f9f5] p-4">
        <QuoteMoney quote={quote} currency={currency} />
        {quote.item && <><p className="text-sm text-text-secondary">Item budget {quote.item.budgeted ? formatBudgetMoney(quote.item.budgeted, currency) : "not set"}</p><QuoteBudgetBar quote={quote} item={quote.item} currency={currency} /></>}
        {!sample && <div className="flex flex-wrap gap-2">
          {archived ? <Button type="button" size="sm" variant="outline" onClick={() => onAction("restore")}>Bring back</Button> : <>
            <Button type="button" size="sm" variant="outline" onClick={() => onAction("edit")}>Edit details</Button>
            {!quote.item && <Button type="button" size="sm" variant="outline" onClick={() => onAction("assign")}>Link item</Button>}
            {quote.item && quote.price && quote.status !== "booked" && <Button type="button" size="sm" onClick={() => onAction("book")}>Book it</Button>}
            {quote.price && quoteValue(quote.price, currency) === undefined && <Button type="button" size="sm" variant="outline" onClick={() => onAction("edit")}>Add conversion rate</Button>}
            {!quote.price && quote.waitingSince && quote.status !== "booked" && <Button type="button" size="sm" variant="outline" onClick={() => onAction("nudge")}>Nudge</Button>}
          </>}
        </div>}
      </div>
    </header>
    <section className={cn(panel, "space-y-5 p-4 sm:p-6")} aria-labelledby="quote-story">
      <h3 id="quote-story" className="text-lg font-semibold">The story so far</h3>
      {[...entriesByDay].map(([day, entries]) => <div key={day} className="space-y-3">
        <div className="flex items-center gap-3 text-sm text-text-tertiary before:h-px before:flex-1 before:bg-border-subtle after:h-px after:flex-1 after:bg-border-subtle">{quoteDate(day)}</div>
        {entries.map(entry => {
          const previous = previousByEntry.get(entry.id);
          const changedPrice = previous && (previous.amount !== entry.price?.amount || previous.currency !== entry.price?.currency);
          return <article key={entry.id} className={cn("w-fit max-w-[93%] space-y-2 rounded-xl border border-border-subtle px-3 py-3 sm:max-w-[78%] sm:px-4", entry.kind === "reply" ? "bg-[#f7f8f3]" : "ml-auto bg-[#eef5ed]", entry.kind === "note" && "bg-[#fff8e9]", entry.price && "w-[93%] border-[#d8e3d8] bg-white sm:w-[72%] sm:px-5")}>
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-text-secondary"><strong className="text-text-primary">{entry.kind === "reply" ? quote.vendor : entry.kind === "note" ? "Private note" : entry.kind === "closed" ? "You closed the wait" : entry.nimi ? "You, drafted by Nimi" : "You"}</strong>{entry.channel && <QuoteChannelTag channel={entry.channel} />}{entry.receivedBy && <span>Received by {entry.receivedBy}</span>}{entry.kind === "reply" && entry.nimi && <span>Logged with Nimi</span>}<time dateTime={entry.at}>{time.format(new Date(entry.at))}</time></p>
            {entry.price && <div className="space-y-1">
              <p className="text-sm font-semibold text-brand-primary">{changedPrice ? "New price" : previous ? "Quote details updated" : "Quote"}</p>
              <p className="flex flex-wrap items-baseline gap-2 break-words text-xl font-semibold">{formatBudgetMoney(entry.price.amount, entry.price.currency)}{previous && changedPrice && <s className="text-sm font-normal text-text-secondary">{formatBudgetMoney(previous.amount, previous.currency)}</s>}</p>
              {entry.price.validUntil && <p className="text-sm text-text-secondary">Valid until {quoteDate(entry.price.validUntil)}</p>}
              {entry.price.deposit !== undefined && <p className="text-sm text-text-secondary">Deposit {formatQuoteDeposit(entry.price)}</p>}
              {entry.price.includes && <p className="whitespace-pre-wrap break-words text-sm">Includes {entry.price.includes}</p>}
            </div>}
            {(entry.price?.attachments ?? entry.attachments)?.map(file => <QuoteFile key={file.id} file={file} preview />)}
            {entry.body && <p className="whitespace-pre-wrap break-words text-sm leading-6">{entry.price && changedPrice && <strong>What changed </strong>}{entry.body}</p>}
          </article>;
        })}
      </div>)}
      {!quote.entries.length && <p className="text-sm text-text-secondary">New replies, requests and notes will appear here.</p>}
    </section>
    {!sample && (composer && !archived ? <QuoteComposer key={composer} kind={composer} event={event} quote={quote} onClose={() => setComposer(null)} onSaved={onSaved} /> : !archived && <div className={cn(panel, "space-y-2 p-4")}>
      <div className="flex flex-wrap gap-2">{([{ kind: "reply", label: "They replied" }, { kind: "asked", label: "I asked" }, { kind: "note", label: "Note" }] as const).map(option => <Button key={option.kind} size="sm" type="button" variant="outline" disabled={quote.status === "booked" && option.kind !== "note"} onClick={() => setComposer(option.kind)}>{option.label}</Button>)}</div>
      <p className="text-sm text-text-secondary">Talk to the vendor on WhatsApp, by email or on a call. Use this history to record what was said.</p>
    </div>)}
  </div>;
}
