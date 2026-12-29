"use client";

import { useEffect, useState } from "react";
import { Archive, CalendarCheck, Clock3, FileText, History, Link2, Pencil, RotateCcw, Send, Star, X } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { getBudgetAttachment } from "@/lib/budget-attachments";
import { formatBudgetMoney, type BudgetAttachment, type BudgetItem } from "@/lib/planner-budget";
import { formatEventDate } from "@/lib/planner-events";
import { nearExpiry, quoteDay, quoteStatusLabels, quoteTerms, quoteValue, waitingAge, type EventQuote, type QuotePrice } from "@/lib/event-quotes";
import { cn } from "@/lib/utils/cn";
import { QuoteChannelTag } from "./quote-channels";

export const quoteDate = (date: string) => formatEventDate(date, { day: "numeric", month: "short", year: "numeric" });
const money = (price: QuotePrice) => formatBudgetMoney(price.amount, price.currency);
export const panel = "min-w-0 rounded-2xl border border-border-subtle bg-white";
export const subtleLink = "text-sm font-semibold text-brand-primary underline-offset-4 hover:underline";
export type QuoteAction = "book" | "shortlist" | "decline" | "edit" | "archive" | "close" | "nudge" | "restore" | "assign";

export function QuoteStatusBadge({ quote }: { quote: EventQuote }) {
  return <span className={cn("inline-flex w-fit rounded-full px-2.5 py-1 text-sm font-semibold",
    quote.status === "waiting" ? "bg-[#fbf1da] text-[#8a5b19]" : ["booked", "shortlisted"].includes(quote.status) ? "bg-[#e7f1e9] text-[#315e45]" : "bg-background-subtle text-text-secondary",
  )}>{quoteStatusLabels[quote.status]}</span>;
}

export const formatQuoteDeposit = (price: QuotePrice) => price.depositUnit === "percent" ? `${price.deposit}%` : formatBudgetMoney(price.deposit ?? 0, price.currency);

export function QuoteValidity({ quote, today }: { quote: EventQuote; today: string }) {
  if (!quote.price?.validUntil) return null;
  const expiring = nearExpiry(quote, today);
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-sm font-medium", expiring ? "bg-[#fbf1da] text-[#905519]" : "bg-background-subtle text-text-secondary")}>{expiring ? "Runs out " : "Valid until "}{quoteDate(quote.price.validUntil)}</span>;
}

async function openQuoteFile(file: BudgetAttachment) {
  const blob = await getBudgetAttachment(file.id, file.sourceUrl);
  if (!blob) throw Error("This file isn’t available in this browser.");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  if (["application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif", "text/plain"].includes(blob.type)) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  } else link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function quoteFileError(problem: unknown) {
  return problem instanceof Error ? problem.message : "The file couldn’t be opened.";
}

export function QuoteFile({ file, preview = false }: { file: BudgetAttachment; preview?: boolean }) {
  const [imageUrl, setImageUrl] = useState("");
  useEffect(() => {
    if (!preview || !/^image\/(jpeg|png|webp|gif)$/.test(file.type ?? "")) return;
    let active = true;
    let url: string | undefined;
    void getBudgetAttachment(file.id, file.sourceUrl).then(blob => {
      if (!active || !blob || !/^image\/(jpeg|png|webp|gif)$/.test(blob.type)) return;
      url = URL.createObjectURL(blob);
      setImageUrl(url);
    }).catch(() => undefined);
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [file.id, file.sourceUrl, file.type, preview]);
  const [error, setError] = useState("");
  function open() {
    setError("");
    void openQuoteFile(file).catch(problem => setError(quoteFileError(problem)));
  }
  return <span className="min-w-0 max-w-full">
    <button type="button" aria-label={`Open file ${file.name}`} onClick={open} className={cn("inline-flex max-w-full items-center gap-2 rounded-lg border border-border-subtle bg-white px-2 py-1.5 text-left text-sm font-medium text-text-secondary hover:text-brand-primary", preview && "w-full p-2.5")}>
      {imageUrl ? (
        // The preview URL is a local Blob, which the image optimizer cannot load.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" className="size-14 shrink-0 rounded-md bg-background-subtle object-contain" />
      ) : <span className={cn("grid shrink-0 place-items-center text-brand-primary", preview && "size-12 rounded-md bg-background-subtle")}><FileText className={preview ? "size-5" : "size-4"} aria-hidden="true" /></span>}
      <span className="min-w-0 [overflow-wrap:anywhere]">{file.name}{preview && <span className="mt-0.5 block font-normal">Open attachment</span>}</span>
    </button>
    {error && <span className="mt-1 block text-sm text-error" role="alert">{error}</span>}
  </span>;
}

function quoteFiles(quote: EventQuote) {
  const entry = quote.entries.findLast(entry => entry.price?.attachments?.length || entry.attachments?.length);
  return quote.price?.attachments?.length ? quote.price.attachments : entry?.price?.attachments ?? entry?.attachments ?? quote.reply?.attachments ?? [];
}

export function QuoteMoney({ quote, currency, stacked=false }: { quote: EventQuote; currency: string; stacked?:boolean }) {
  if (!quote.price) return <span className="text-sm font-semibold">Awaiting price</span>;
  const converted = quoteValue(quote.price, currency);
  return <div className="min-w-0">
    <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-1",stacked&&"[&>p]:basis-full")}><p className="break-words text-2xl font-semibold tracking-tight tabular-nums">{money(quote.price)}</p>{quote.previous&&<><s className="text-sm text-text-secondary">{money(quote.previous)}</s><span className="rounded-full bg-[#f2eee3] px-2 py-0.5 text-xs font-semibold text-[#7d652f]">Revised</span></>}</div>
    {quote.price.currency !== currency && <p className="mt-1 text-sm text-text-secondary">{converted === undefined ? "Rate needed to compare" : `≈ ${formatBudgetMoney(converted, currency)}`}</p>}
  </div>;
}

export function QuoteBudgetBar({ quote, item, currency }: { quote: EventQuote; item?: BudgetItem; currency: string }) {
  const value = quoteValue(quote.price, currency);
  if (!item || !item.budgeted || value === undefined) return <p className="text-sm text-text-secondary">{value === undefined && quote.price ? "Conversion rate needed" : !item?.budgeted ? "Budget not set" : "Price not set"}</p>;
  const delta = value - item.budgeted;
  const used = (value / item.budgeted) * 100;
  return <div className="space-y-1.5">
    <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-[#edf0ea]"><div className={cn("h-full rounded-full", delta > 0 ? "bg-[#c58c46]" : "bg-[#669777]")} style={{ width: `${Math.min(100, used)}%` }} /></div>
    <p className={cn("text-sm font-medium", delta > 0 ? "text-[#8d571e]" : "text-brand-primary")}>{delta === 0 ? "Matches budget" : `${formatBudgetMoney(Math.abs(delta), currency)} ${delta > 0 ? "over" : "under"} budget`}</p>
  </div>;
}

function QuoteMenu({ quote, onAction, onOpen, archived }: {
  quote: EventQuote; onAction?: (action: QuoteAction) => void; onOpen: () => void; archived: boolean;
}) {
  const [error, setError] = useState("");
  const controls = [
    { label: "Link a budget item", icon: Link2, action: "assign", visible: !quote.item },
    { label: "Book it", icon: CalendarCheck, action: "book", visible: !!quote.price && !!quote.item && quote.status !== "booked" },
    { label: quote.status === "shortlisted" ? "Remove from shortlist" : "Shortlist", icon: Star, action: "shortlist", visible: !!quote.price && quote.status !== "booked" },
    { label: "Decline", icon: X, action: "decline", visible: !!quote.price && quote.status !== "booked" },
    { label: "Close request", icon: X, action: "close", visible: !!quote.waitingSince && quote.status !== "booked" },
    { label: "Edit", icon: Pencil, action: "edit", visible: true },
    { label: "Archive", icon: Archive, action: "archive", visible: quote.status !== "booked" },
  ] as const;
  const files = quoteFiles(quote);
  return <>
    <ActionMenu label={`Actions for ${quote.vendor}`} items={[
      { label: "Open history", icon: <History />, onSelect: onOpen },
      ...files.map(file => ({ label: files.length === 1 ? "Open file" : `Open ${file.name}`, icon: <FileText />, onSelect: () => {
        setError("");
        void openQuoteFile(file).catch(problem => setError(quoteFileError(problem)));
      } })),
      ...(archived
        ? [{ label: "Bring back", icon: <RotateCcw />, disabled: !onAction, onSelect: () => onAction?.("restore") }]
        : controls.filter(row => row.visible).map(({ label, icon: Icon, action }) => ({
          label, icon: <Icon />, destructive: action === "decline", disabled: !onAction, onSelect: () => onAction?.(action),
        }))),
    ]} />
    {error && <p role="alert" className="basis-full text-right text-sm text-error">{error}</p>}
  </>;
}

export function QuoteRow({ quote, currency, today, onAction, onOpen, archived = false }: {
  quote: EventQuote; currency: string; today: string; onAction?: (action: QuoteAction) => void; onOpen: () => void; archived?: boolean;
}) {
  const latest = quote.entries.findLast(entry => entry.kind !== "note");
  const summary=quote.entries.findLast(entry=>entry.kind==="reply")?.body||quote.price?.includes;
  return <article data-priced-quote={!archived&&quote.price?quote.id:undefined} className="relative grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,auto)_auto] sm:px-5">
    <button type="button" aria-label={`Open quote from ${quote.vendor}`} aria-haspopup="dialog" onClick={onOpen} className="absolute inset-0 rounded-xl bg-white hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-brand-primary" />
    <div className="pointer-events-none relative min-w-0">
      <h4 className="break-words text-base font-semibold">{quote.vendor}</h4>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-text-secondary">
        {quote.channel && <QuoteChannelTag channel={quote.channel} />}

        {!quote.price && latest && <span>Asked {quoteDate(quoteDay(latest.at))}</span>}
      </div>
      {summary && quote.price && <p className="mt-2 line-clamp-1 text-sm text-text-secondary">{summary}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {!archived && quoteFiles(quote).map(file => <span key={file.id} className="pointer-events-auto min-w-0"><QuoteFile file={file} /></span>)}
        <span className="inline-flex items-center gap-1 text-sm text-text-tertiary"><History className="size-3.5" />{quote.entries.length} {quote.entries.length === 1 ? "update" : "updates"}</span>
      </div>
      {!quote.price && quote.waitingSince && !archived && quote.status !== "booked" && <div className="mt-2"><QuoteWaitingBadge since={quote.waitingSince} today={today}/></div>}
    </div>
    <div className="pointer-events-none relative col-start-1 row-start-2 space-y-1.5 sm:col-start-auto sm:row-start-auto">
      {quote.price && <QuoteMoney quote={quote} currency={currency} stacked />}
      <QuoteStatusBadge quote={quote} />
      <QuoteValidity quote={quote} today={today} />
      {archived && quote.lastActivity && <p className="text-sm text-text-secondary">Last updated {quoteDate(quoteDay(quote.lastActivity))}</p>}
    </div>
    <div className="pointer-events-none relative col-start-2 row-start-1 flex flex-wrap items-start justify-end gap-1.5 sm:col-start-auto sm:row-start-auto">
      {onAction && !quote.price && !archived && quote.waitingSince && quote.status !== "booked" && <Button type="button" variant="outline" size="sm" className="pointer-events-auto order-2 sm:order-none" onClick={() => onAction("nudge")}>Nudge</Button>}
      {onAction && archived && <Button type="button" variant="outline" size="sm" className="pointer-events-auto" leadingIcon={<RotateCcw className="size-3.5" />} onClick={() => onAction("restore")}>Bring back</Button>}
      <div className="pointer-events-auto"><QuoteMenu quote={quote} archived={archived} onOpen={onOpen} onAction={onAction} /></div>
    </div>
  </article>;
}

export function QuoteComparison({ quotes, item, currency, onBook, onOpen }: { quotes: EventQuote[]; item: BudgetItem; currency: string; onBook?: (quote: EventQuote) => void; onOpen?: (quote: EventQuote) => void }) {
  const priced = quotes.filter(quote => quote.price);
  const [first, setFirst] = useState(priced[0]?.id ?? "");
  const [second, setSecond] = useState(priced[1]?.id ?? "");
  const a = priced.find(quote => quote.id === first) ?? priced[0];
  const b = priced.find(quote => quote.id === second && quote.id !== a?.id) ?? priced.find(quote => quote.id !== a?.id);
  const columns = [a, b].filter(quote => !!quote);
  const values = priced.map(quote => quoteValue(quote.price, currency));
  const lowest = values.length > 1 && values.every((value): value is number => value !== undefined) && new Set(values).size > 1
    ? Math.min(...values)
    : undefined;
  if (!columns.length) return <p className="px-5 py-6 text-sm text-text-secondary">Quotes with a price appear here when they arrive.</p>;
  return <div className="space-y-3 p-3 sm:p-4">
    {priced.length > 2 && <div className="grid grid-cols-2 gap-2">
      <Select ariaLabel="First quote to compare" value={a?.id} options={priced.map(quote => ({ label: quote.vendor, value: quote.id, disabled: quote.id === b?.id }))} onValueChange={setFirst} />
      <Select ariaLabel="Second quote to compare" value={b?.id} options={priced.map(quote => ({ label: quote.vendor, value: quote.id, disabled: quote.id === a?.id }))} onValueChange={setSecond} />
    </div>}
    <div className={cn("grid grid-cols-1 gap-3", columns.length > 1 && "sm:grid-cols-2 sm:gap-4")}>{columns.map(quote => {
      const price = quote.price!;
      const terms = quoteTerms(quote);
      const cheapest = lowest !== undefined && quoteValue(price, currency) === lowest;
      return <article key={quote.id} className="min-w-0 space-y-3 rounded-xl border border-border-subtle bg-[#fafbf7] p-3 sm:p-4">
        <button type="button" aria-haspopup="dialog" onClick={() => onOpen?.(quote)} className="flex min-w-0 items-start gap-1.5 break-words text-left text-sm font-semibold hover:underline">
          <span className="min-w-0">{quote.vendor}</span><History className="size-3.5 shrink-0 text-text-tertiary" aria-hidden="true" />
        </button>
        <QuoteMoney quote={quote} currency={currency} />
        <div className="flex flex-wrap items-center gap-1.5">
          {cheapest && <span className="rounded-full bg-brand-primary px-2.5 py-1 text-sm font-semibold text-white">Lowest</span>}
          <QuoteStatusBadge quote={quote} />
        </div>
        <QuoteBudgetBar quote={quote} item={item} currency={currency} />
        <dl className="grid gap-2 border-t border-border-subtle pt-3 text-sm leading-5">
          <div><dt className="font-semibold">Includes</dt><dd className="break-words text-text-secondary">{terms.includes || "Not added"}</dd></div>
          <div><dt className="font-semibold">Deposit</dt><dd className="break-words text-text-secondary">{terms.deposit ? formatQuoteDeposit(terms.deposit) : "Not added"}</dd></div>
          <div><dt className="font-semibold">Valid until</dt><dd className="text-text-secondary">{price.validUntil ? quoteDate(price.validUntil) : "Not added"}</dd></div>
          <div><dt className="font-semibold">Last heard</dt><dd className="text-text-secondary">{terms.lastHeard ? quoteDate(quoteDay(terms.lastHeard)) : "No reply yet"}</dd></div>
        </dl>
        {onOpen && (!terms.includes || !terms.deposit || !price.validUntil) && <Button type="button" variant="outline" size="sm" onClick={() => onOpen(quote)}>Add details</Button>}
        {onBook && quote.status !== "booked" && <Button type="button" variant="outline" size="sm" className="w-full whitespace-normal" onClick={() => onBook(quote)}>Book {quote.vendor}</Button>}
      </article>;
    })}</div>
  </div>;
}

export function QuoteWaitingBadge({since,today}:{since:string;today:string}) {
 const age=waitingAge(since,today);
 const label=age==="Today"?"Just requested":`Waiting ${age.replace(/ ago$/,"")}`;
 return <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#fae8c9] px-2.5 py-1 text-sm font-semibold text-[#8a5718]" title="Waiting for the vendor’s reply"><Clock3 className="size-4 shrink-0" aria-hidden="true"/>{label}</span>;
}

export function QuotePricedCard({quote,currency,today,onAction,onOpen}:{quote:EventQuote;currency:string;today:string;onAction?:(action:QuoteAction)=>void;onOpen:()=>void}) {
 const terms=quoteTerms(quote),price=quote.price!,latestNote=quote.entries.findLast(entry=>entry.kind==="reply")?.body.trim();
 const missing=!terms.includes||!terms.deposit||!price.validUntil;
 return <article data-priced-quote={quote.id} className="flex min-w-0 flex-col rounded-xl bg-white p-4 shadow-[0_3px_18px_-8px_#244e3c30]">
  <div className="flex items-start justify-between gap-2"><div className="min-w-0"><button type="button" onClick={onOpen} aria-haspopup="dialog" className="break-words text-left text-base font-semibold text-text-primary hover:text-brand-primary">{quote.vendor}</button><div className="mt-2 flex flex-wrap items-center gap-2"><QuoteChannelTag channel={quote.channel||"Other"}/><span className="text-xs text-text-secondary">{terms.lastHeard?`Received ${quoteDate(quoteDay(terms.lastHeard))}`:"Recorded quote"}</span></div></div><div ><QuoteMenu quote={quote} archived={false} onAction={onAction} onOpen={onOpen}/></div></div>
  <div className="mt-4 space-y-3"><QuoteMoney quote={quote} currency={currency}/><QuoteBudgetBar quote={quote} item={quote.item} currency={currency}/></div>
  <div className="mt-4 space-y-3 border-t border-border-subtle pt-3">
    <dl className="space-y-3 text-sm leading-6">{terms.includes&&<div><dt className="text-xs font-medium text-text-secondary">Includes</dt><dd className="whitespace-pre-wrap break-words">{terms.includes}</dd></div>}{terms.deposit&&<div className="flex flex-wrap justify-between gap-2"><dt className="text-text-secondary">Deposit</dt><dd className="font-medium">{formatQuoteDeposit(terms.deposit)}</dd></div>}{price.validUntil&&<div className="flex flex-wrap justify-between gap-2"><dt className="text-text-secondary">Valid until</dt><dd className={cn("font-medium",nearExpiry(quote,today)&&"text-[#9b631e]")}>{quoteDate(price.validUntil)}</dd></div>}</dl>
    {latestNote&&latestNote!==terms.includes&&<div className="text-sm leading-6"><p className="text-xs font-medium text-text-secondary">Vendor note</p><p className="whitespace-pre-wrap break-words">{latestNote}</p></div>}
    {missing&&onAction&&<button type="button" onClick={()=>onAction("edit")} className="min-h-9 text-sm font-semibold text-brand-primary hover:underline">Add details</button>}
    {quoteFiles(quote).length>0&&<div className="flex flex-wrap gap-2">{quoteFiles(quote).map(file=><QuoteFile key={file.id} file={file}/>)}</div>}
  </div>
  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4"><QuoteStatusBadge quote={quote}/><div className="flex flex-wrap gap-2">{quote.status!=="booked"&&<><Button size="sm" variant="outline" leadingIcon={<Star className="size-4" weight={quote.status==="shortlisted"?"fill":"regular"}/>} disabled={!onAction} onClick={()=>onAction?.("shortlist")}>{quote.status==="shortlisted"?"Shortlisted":"Shortlist"}</Button><Button size="sm" disabled={!onAction} onClick={()=>onAction?.(quote.item?"book":"assign")}>{quote.item?"Book":"Link item"}</Button></>}</div></div>
 </article>;
}
export function QuoteWaitingLine({quote,today,onAction,onOpen}:{quote:EventQuote;today:string;onAction?:(action:QuoteAction)=>void;onOpen:()=>void}) { return <article data-waiting-quote={quote.id} className="flex min-h-14 min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-[#fff8ec] px-3 py-3"><button type="button" onClick={onOpen} aria-haspopup="dialog" title={quote.vendor} className="max-w-56 truncate text-left text-sm font-semibold text-text-primary hover:text-brand-primary">{quote.vendor}</button><QuoteChannelTag channel={quote.channel||"Other"}/>{quote.waitingSince&&<><span className="text-sm text-text-secondary">Asked {quoteDate(quoteDay(quote.waitingSince))}</span><span className="sr-only">Reply pending</span><QuoteWaitingBadge since={quote.waitingSince} today={today}/></>}<div className="ml-auto flex shrink-0 items-center gap-1"><Button size="sm" variant="outline" leadingIcon={<Send className="size-4" />} disabled={!onAction} onClick={()=>onAction?.("nudge")}>Nudge</Button><QuoteMenu quote={quote} archived={false} onAction={onAction} onOpen={onOpen}/></div></article>; }
