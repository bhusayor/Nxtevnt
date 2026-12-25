"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Archive, CalendarClock, ChevronDown, ClipboardList, Clock3, FileText, LayoutGrid, List, Plus } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { budgetToday, formatBudgetMoney, isBooked, type BudgetGroup, type BudgetItem } from "@/lib/planner-budget";
import { useBusinessWorkspace } from "@/lib/planner-business-workspace";
import { usePlannerVendorReplies } from "@/lib/planner-vendor-replies";
import { useVendorRequests } from "@/lib/planner-vendor-requests";
import { addEventQuoteEntry, applyQuoteExampleAction, bookEventQuote, confirmQuoteStatus, useSavedEventQuotes, type QuoteStatusAction } from "@/lib/event-quote-store";
import { eventQuoteListId, eventQuoteSamples, sampleQuoteCurrency, sampleQuoteListId, sampleQuotePrefix, visibleQuoteExamples } from "@/lib/event-quote-samples";
import { assembleEventQuotes, isArchivedQuote, nearExpiry, quoteValue, type EventQuote } from "@/lib/event-quotes";
import type { PlannerEvent } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";
import { ServiceDialog } from "../guest-services/service-ui";
import { BudgetGroupBadge, budgetGroupColor } from "./budget-group-icon";
import { panel, QuotePricedCard, QuoteWaitingLine, QuoteRow, type QuoteAction } from "./event-quote-display";
import { CountCard } from "../business/business-ui";
import { EventQuoteForm } from "./event-quote-form";
import { QuoteChangeNotice, type QuoteNotice } from "./quote-change-notice";
import { EventQuoteThread, QuoteNudge } from "./event-quote-thread";

type OpenDialog =
  | { action: "add"; itemId?: string }
  | { action: "edit" | "assign" | "book" | "nudge"; quote: EventQuote };

function statusConfirmation(action: QuoteStatusAction, quote: EventQuote) {
  const vendor = quote.vendor;
  return {
    shortlist: quote.status === "shortlisted"
      ? { title: "Remove from shortlist?", detail: `${vendor}’s quote will stay in Active quotes.`, button: "Remove from shortlist", saved: "Removed from shortlist." }
      : { title: "Shortlist this quote?", detail: `${vendor} will be marked Shortlisted for this budget item.`, button: "Shortlist quote", saved: "Quote shortlisted." },
    decline: { title: "Decline this quote?", detail: `${vendor}’s quote will move to Archived as Declined.`, button: "Decline quote", saved: "Quote declined and moved to Archived." },
    archive: { title: "Archive this quote?", detail: `${vendor}’s quote and history will move to Archived.`, button: "Archive quote", saved: "Quote archived." },
    close: { title: "Close this request?", detail: quote.price
      ? `The wait for ${vendor}’s reply will end. Their current price will stay in Active quotes.`
      : `The request to ${vendor} will move to Archived.`, button: "Close request", saved: "Request closed." },
    restore: { title: "Bring this quote back?", detail: `${vendor}’s quote and history will return to Active quotes.`, button: "Bring back", saved: "Quote restored." },
  }[action];
}

function groupQuotes(items: BudgetItem[], active: EventQuote[], archived: EventQuote[]) {
  return items.map(item => ({
    item,
    active: active.filter(quote => quote.item?.id === item.id),
    closed: archived.filter(quote => quote.item?.id === item.id && quote.status === "not-chosen").length,
  })).filter(group => group.active.length || group.closed)
    .sort((a, b) => Number(isBooked(a.item)) - Number(isBooked(b.item)) || a.item.name.localeCompare(b.item.name));
}

function QuoteGroup({ quotes, item, group, currency, today, closed, expanded, onExpandedChange, onAction, onOpen, onArchive }: {
  quotes: EventQuote[]; item?: BudgetItem; group?: BudgetGroup; currency: string; today: string; closed: number; expanded:boolean; onExpandedChange:(expanded:boolean)=>void;
  onAction?: (action: QuoteAction, quote: EventQuote) => void;
  onOpen: (quote: EventQuote) => void;
  onArchive: () => void;
}) {
  const [view,setView]=useState<"cards"|"list">("cards");
  const contentId=useId();
  const sectionName=item?.name||"Needs a budget item";
  const priced=quotes.filter(quote=>quote.price),waiting=quotes.filter(quote=>!quote.price);
  const color=budgetGroupColor(group?.name||item?.name||"");
  return <section id={item?`quote-item-${item.id}`:undefined} className="min-w-0 overflow-hidden rounded-2xl border border-border-subtle bg-white" aria-label={item?.name??"Needs a budget item"}>
    <header className={cn("flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5",expanded&&"border-b border-border-subtle")} style={{backgroundColor:`${color}14`}}>
      <div className="flex min-w-0 items-center gap-3"><button id={`${contentId}-toggle`} type="button" aria-expanded={expanded} aria-controls={contentId} aria-label={`${expanded?"Collapse":"Expand"} ${sectionName} section`} title={expanded?"Collapse section":"Expand section"} onClick={()=>onExpandedChange(!expanded)} className="flex size-10 shrink-0 items-center justify-center rounded-lg text-brand-primary hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"><ChevronDown className={cn("size-5 transition-transform motion-reduce:transition-none",!expanded&&"-rotate-90")} aria-hidden="true"/></button><BudgetGroupBadge name={group?.name||item?.name||"Budget"}/><div className="min-w-0">{group&&<p className="text-xs font-medium text-text-secondary">{group.name}</p>}<h3 className="text-base font-semibold">{item?.name||"Needs a budget item"}</h3><p className="mt-1 text-sm text-text-secondary">{item?`${isBooked(item)?"Booked":"Not booked"} · Budget ${formatBudgetMoney(item.budgeted,currency)}`:"Link this quote to a budget item."}</p></div></div>
      <div className="inline-flex shrink-0 gap-1 rounded-xl bg-white/70 p-1" role="group" aria-label={`Quote layout for ${item?.name||"unlinked quotes"}`}>
        {[{value:"list" as const,label:"List",Icon:List},{value:"cards" as const,label:"Cards",Icon:LayoutGrid}].map(({value,label,Icon})=><button key={value} type="button" aria-pressed={view===value} onClick={()=>{setView(value);onExpandedChange(true);}} className={cn("inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors",view===value?"bg-white text-brand-primary shadow-sm":"text-text-secondary hover:bg-white/70")}><Icon className="size-4" aria-hidden="true"/>{label}</button>)}
      </div>
    </header>
    <div id={contentId} role="region" aria-labelledby={`${contentId}-toggle`} hidden={!expanded}>
    {waiting.length>0&&<div className="space-y-3 border-b border-border-subtle px-4 py-4 sm:px-5" data-waiting-section><h4 className="flex items-center gap-2 text-sm font-semibold text-[#8a5718]"><Clock3 className="size-4" aria-hidden="true"/>Still waiting <span className="rounded-full bg-[#fae8c9] px-2 py-0.5 tabular-nums">{waiting.length}</span></h4>{waiting.map(quote=><QuoteWaitingLine key={quote.id} quote={quote} today={today} onAction={onAction?(action)=>onAction(action,quote):undefined} onOpen={()=>onOpen(quote)}/>)}</div>}
    {priced.length>0&&<div><h4 className="px-4 pt-4 text-sm font-semibold text-text-secondary sm:px-5">Quotes received · {priced.length}</h4><div className={cn(view==="cards"?"grid items-stretch gap-4 bg-[#fafbf9] p-4 md:grid-cols-2 xl:grid-cols-3 sm:p-5":"divide-y divide-border-subtle bg-white")} data-priced-view={view}>{priced.map(quote=>view==="cards"?<QuotePricedCard key={quote.id} quote={quote} currency={currency} today={today} onAction={onAction?(action)=>onAction(action,quote):undefined} onOpen={()=>onOpen(quote)}/>:<QuoteRow key={quote.id} quote={quote} currency={currency} today={today} onAction={onAction?(action)=>onAction(action,quote):undefined} onOpen={()=>onOpen(quote)}/>)}</div></div>}
    {closed>0&&<p className="border-t border-border-subtle px-4 py-3 text-sm text-text-secondary">{closed} other {closed===1?"quote":"quotes"} in Archived. <button type="button" className="min-h-9 font-semibold text-brand-primary hover:underline" onClick={onArchive}>See archived quotes</button></p>}
    </div>
  </section>;
}

export function EventQuotesWorkspace({ event, items, groups, initialQuoteId }: {
  event: PlannerEvent; items: BudgetItem[]; groups: BudgetGroup[]; initialQuoteId?: string;
}) {
  useEffect(()=>{let id="";try{id=decodeURIComponent(window.location.hash.slice(1));}catch{return;}if(!id.startsWith("quote-item-"))return;const frame=requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:"start"}));return()=>cancelAnimationFrame(frame);},[event.id]);
  const savedQuotes = useSavedEventQuotes();
  const requests = useVendorRequests();
  const replies = usePlannerVendorReplies();
  const { vendors } = useBusinessWorkspace();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [statusChange, setStatusChange] = useState<{ kind: QuoteStatusAction; quote: EventQuote }>();
  const [notice, setNotice] = useState<QuoteNotice | null>(null);
  const [error, setError] = useState("");
  const today = budgetToday();
  const realItems = items.filter(item => item.status !== "cancelled");
  const realQuotes = assembleEventQuotes(event, realItems, savedQuotes, requests, replies, today, new Map(vendors.map(vendor => [vendor.name.trim().toLowerCase(), vendor.phone])));
  const showSamples = initialQuoteId !== eventQuoteListId;
  const [selectedId, setSelectedId] = useState(initialQuoteId === sampleQuoteListId || initialQuoteId === eventQuoteListId ? undefined : initialQuoteId);
  const [showArchived, setShowArchived] = useState(false);
  const [sectionExpansion,setSectionExpansion]=useState<{all:boolean;sections:Record<string,boolean>}>({all:true,sections:{}});
  function expansionFor(id:string){return {expanded:sectionExpansion.sections[id]??sectionExpansion.all,onExpandedChange:(expanded:boolean)=>setSectionExpansion(current=>({...current,sections:{...current.sections,[id]:expanded}}))};}
  const [summaryFilter, setSummaryFilter] = useState("all");
  const lastTrigger = useRef<HTMLElement | null>(null);
  const activeButton = useRef<HTMLButtonElement>(null);
  const archiveButton = useRef<HTMLButtonElement>(null);
  const sampleData = showSamples ? visibleQuoteExamples(eventQuoteSamples(event.id, today),realItems,groups) : undefined;
  const currency = event.currency || "NGN";
  const sampleActive = sampleData?.quotes.filter(quote => !isArchivedQuote(quote)) ?? [];
  const sampleArchived = sampleData?.quotes.filter(isArchivedQuote) ?? [];
  const current = realQuotes.find(quote => quote.id === selectedId) ?? sampleData?.quotes.find(quote => quote.id === selectedId);
  const currentIsSample = current?.id.startsWith(sampleQuotePrefix) ?? false;
  const active = realQuotes.filter(quote => !isArchivedQuote(quote));
  const visibleActive=[...active,...sampleActive];
  const archived = realQuotes.filter(isArchivedQuote);
  const matchesSummary = (quote: EventQuote) => summaryFilter === "all" || summaryFilter === "priced" && Boolean(quote.price) || summaryFilter === "waiting" && Boolean(!quote.price && quote.waitingSince && quote.status !== "booked") || summaryFilter === "expiring" && nearExpiry(quote, today) || summaryFilter === "to-book" && Boolean(quote.item && !isBooked(quote.item));
  const filteredActive = active.filter(matchesSummary);
  const unlinked = filteredActive.filter(quote => !quote.item);
  const unquoted = realItems.filter(item => !isBooked(item) && !realQuotes.some(quote => quote.item?.id === item.id));
  const grouped = groupQuotes(realItems, filteredActive, archived).filter(entry => summaryFilter === "all" || summaryFilter === "to-book" && !isBooked(entry.item) || entry.active.length > 0);
  const sampleGroups=sampleData?groupQuotes(sampleData.items,sampleActive.filter(matchesSummary),sampleArchived).filter(entry=>summaryFilter==="all"||summaryFilter==="to-book"&&!isBooked(entry.item)||entry.active.length>0):[];
  const visibleSectionIds=[...(unlinked.length?["unlinked"]:[]),...grouped.map(entry=>entry.item.id),...sampleGroups.map(entry=>entry.item.id)];
  const hasExpandedSection=visibleSectionIds.some(id=>sectionExpansion.sections[id]??sectionExpansion.all);
  const archivedCount = archived.length + sampleArchived.length;
  const metrics = [
    { label: "Quotes in", filter: "priced", detail: "Show priced quotes only", value: visibleActive.filter(quote => quote.price).length, icon: FileText, tone: "bg-[#edf3f9] text-[#4c738f]" },
    { label: "Waiting for a reply", filter: "waiting", detail: "Show waiting only", value: visibleActive.filter(quote => !quote.price && quote.waitingSince && quote.status !== "booked").length, icon: Clock3, tone: "bg-[#fbf1dd] text-[#93671f]" },
    { label: "Running out soon", filter: "expiring", detail: "Show running out only", value: visibleActive.filter(quote => nearExpiry(quote, today)).length, icon: CalendarClock, tone: "bg-[#f9eee0] text-[#976138]" },
    { label: "Items still to book", filter: "to-book", detail: "Show items to book", value: [...realItems,...(sampleData?.items??[])].filter(item => !isBooked(item)).length, icon: ClipboardList, tone: "bg-[#e8f2e9] text-[#3c6b4f]" },
  ];

  function openQuote(quote: EventQuote) {
    lastTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setError("");
    setSelectedId(quote.id);
  }

  function openArchive() {
    setShowArchived(true);
    archiveButton.current?.focus();
  }

  function report(message: string, undo?: () => void) { setNotice({ message, undo }); setError(""); }
  function action(kind: QuoteAction, quote: EventQuote) {
    setError("");
    if(kind==="nudge"&&quote.price)return;
    if (kind === "edit" || kind === "assign" || kind === "nudge") { setDialog({ action: kind, quote }); return; }
    if (kind === "book") {
      if (quote.price && quoteValue(quote.price, currency) === undefined) { setDialog({ action: "edit", quote }); return; }
      setDialog({ action: "book", quote }); return;
    }
    setStatusChange({ kind, quote });
  }

  const confirmation = statusChange && statusConfirmation(statusChange.kind, statusChange.quote);
  function closeConfirmation() { setStatusChange(undefined); setError(""); }

  const editingExample=dialog&&"quote" in dialog&&dialog.quote.id.startsWith(sampleQuotePrefix);
  const booking = dialog?.action === "book" ? dialog.quote : undefined;
  const bookingAmount = quoteValue(booking?.price, currency);
  const replacing = booking?.item && isBooked(booking.item);
  return <div className="min-w-0 space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Quotes</h2>
        <p className="mt-1 text-sm text-text-secondary">Track vendor replies, compare prices and decide what to book.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" leadingIcon={<Plus className="size-4" />} onClick={() => setDialog({ action: "add" })}>Add quote</Button>
      </div>
    </header>
      <dl className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4" aria-label="Event quote summary">
        {metrics.map(({ filter, icon: Icon, ...metric }) => <CountCard key={metric.label} {...metric} icon={<Icon className="size-4" />} pressed={summaryFilter === filter && !showArchived} onClick={()=>{setShowArchived(false);setSummaryFilter(summaryFilter === filter ? "all" : filter);}} />)}
      </dl>
    <div className="flex flex-wrap items-center justify-between gap-2" role="group" aria-label="Quote list view">
      <div className="inline-flex items-center gap-1 rounded-xl bg-[#f2f4f3] p-1">
        <button ref={activeButton} type="button" aria-pressed={!showArchived} onClick={() => setShowArchived(false)} className={cn("min-h-9 rounded-lg border px-3 text-sm font-semibold", showArchived ? "border-transparent text-text-secondary" : "border-[#dce5df] bg-white text-brand-primary shadow-sm")}>Active quotes</button>
        <button ref={archiveButton} type="button" aria-pressed={showArchived} onClick={() => setShowArchived(true)} className={cn("inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 text-sm font-semibold", showArchived ? "border-[#dce5df] bg-white text-brand-primary shadow-sm" : "border-transparent text-text-secondary")}>
          <Archive className="size-4" aria-hidden="true" />Archived <span className="rounded-full bg-background-subtle px-1.5 text-sm tabular-nums">{archivedCount}</span>
        </button>
      </div>
      {!showArchived&&<Button type="button" size="sm" variant="outline" className="ml-auto shrink-0" disabled={!visibleSectionIds.length} leadingIcon={<ChevronDown className={cn("size-4 transition-transform motion-reduce:transition-none",hasExpandedSection&&"rotate-180")} aria-hidden="true"/>} onClick={()=>setSectionExpansion({all:!hasExpandedSection,sections:{}})}>{hasExpandedSection?"Collapse all":"Expand all"}</Button>}
    </div>
    {showArchived ? <>
      <section className={panel} aria-label="Archived event quotes">
        <p className="border-b border-border-subtle px-4 py-3 text-sm leading-5 text-text-secondary">Declined, expired and unchosen quotes, closed requests, and quotes with 90 days of inactivity appear here.</p>
        <div className="divide-y divide-border-subtle">
          {archived.map(quote => <QuoteRow key={quote.id} quote={quote} currency={currency} today={today} archived onOpen={() => openQuote(quote)} onAction={kind => action(kind, quote)} />)}
          {!archived.length && <p className="p-5 text-sm text-text-secondary">No archived event quotes.</p>}
        </div>
      </section>
      {sampleArchived.length > 0 && <section aria-label="Archived sample quotes" className={cn(panel, "divide-y divide-border-subtle")}>
        <h3 className="px-4 py-3 text-sm font-semibold">Archived sample quotes</h3>
        {sampleArchived.map(quote => <QuoteRow key={quote.id} quote={quote} currency={sampleQuoteCurrency} today={today} archived onOpen={() => openQuote(quote)} />)}
      </section>}
    </> : <>
      {unlinked.length > 0 && <QuoteGroup {...expansionFor("unlinked")} quotes={unlinked} currency={currency} today={today} closed={0} onAction={action} onOpen={openQuote} onArchive={openArchive} />}
      {(grouped.length > 0 || sampleData) && <section className="space-y-5" aria-label="Quotes by budget item">
        <h3 className="text-sm font-semibold">Quotes by budget item</h3>
        {grouped.map(entry => <QuoteGroup key={entry.item.id} {...expansionFor(entry.item.id)} quotes={entry.active} item={entry.item} group={groups.find(group => group.id === entry.item.groupId)} closed={entry.closed} currency={currency} today={today} onAction={action} onOpen={openQuote} onArchive={openArchive} />)}
        {sampleData && sampleGroups.map(entry => <QuoteGroup key={entry.item.id} {...expansionFor(entry.item.id)} quotes={entry.active} item={entry.item} group={sampleData.groups.find(group => group.id === entry.item.groupId)} closed={entry.closed} currency={sampleQuoteCurrency} today={today} onAction={action} onOpen={openQuote} onArchive={openArchive} />)}
      </section>}
      {unquoted.length > 0 && (summaryFilter === "all" || summaryFilter === "to-book") && <details className={cn(panel, "group")} open={summaryFilter === "to-book" || !realQuotes.length && !showSamples}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">Items without quotes <span className="flex items-center gap-2 text-text-secondary">{unquoted.length}<ChevronDown className="size-4 group-open:rotate-180" /></span></summary>
          <ul className="divide-y divide-border-subtle border-t border-border-subtle">{unquoted.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <BudgetGroupBadge name={groups.find(group => group.id === item.groupId)?.name ?? item.name} />
              <span className="min-w-0 break-words text-sm">{item.name} <span className="text-sm text-text-secondary">· {formatBudgetMoney(item.budgeted, currency)}</span></span>
            </div>
            <Button size="sm" type="button" variant="outline" onClick={() => setDialog({ action: "add", itemId: item.id })}>Add quote</Button>
          </li>)}</ul>
      </details>}
      {summaryFilter!=="all" && !filteredActive.length && !sampleActive.some(matchesSummary) && !(summaryFilter==="to-book" && (unquoted.length||grouped.length)) && <section role="status" className={cn(panel,"p-8 text-center")}><h3 className="font-semibold">No quotes match this filter</h3><p className="mt-2 text-sm text-text-secondary">Try another filter or show all active quotes.</p><Button className="mt-4" size="sm" variant="outline" onClick={()=>setSummaryFilter("all")}>Show all quotes</Button></section>}
      {!sampleData && !active.length && !unquoted.length && !grouped.length && <section className={cn(panel, "border-dashed p-8 text-center")}><h3 className="font-semibold">No quotes yet</h3><p className="mt-2 text-sm text-text-secondary">Record a request or add a quote you’ve received. You can create a budget item as you go.</p></section>}
    </>}
    {current ? <ServiceDialog key={current.id} title={current.vendor} description={currentIsSample ? `Sample quote · ${current.item?.name ?? "Quote history"}` : current.item?.name ?? "Quote history"} wide covered={!!dialog || !!statusChange}
      contentClassName="max-w-4xl" bodyClassName="overscroll-contain px-4 py-4 sm:px-6 [scrollbar-gutter:stable]"
      footer={notice ? <QuoteChangeNotice notice={notice} onChange={setNotice} inline /> : undefined}
      onClose={() => setSelectedId(undefined)}
      onCloseAutoFocus={e => {
        e.preventDefault();
        const target = lastTrigger.current?.isConnected && lastTrigger.current !== document.body
          ? lastTrigger.current
          : (showArchived ? archiveButton : activeButton).current;
        target?.focus({ preventScroll: true });
      }}>
      {error && !dialog && !statusChange && <p role="alert" className="mb-3 rounded-lg bg-error-soft p-3 text-sm text-error">{error}</p>}
      <EventQuoteThread event={event} quote={current} sample={currentIsSample} onAction={kind => action(kind, current)} onSaved={report} />
    </ServiceDialog> :
      selectedId ? <ServiceDialog title="Quote unavailable" description="Return to Quotes to continue." onClose={() => setSelectedId(undefined)}>
        <Button type="button" variant="outline" onClick={() => setSelectedId(undefined)}>Back to quotes</Button>
      </ServiceDialog> : <QuoteChangeNotice notice={notice} onChange={setNotice} />}
    {error && !current && !dialog && !statusChange && <p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{error}</p>}
    {dialog && (dialog.action === "add" || dialog.action === "edit" || dialog.action === "assign") && <EventQuoteForm
      event={event} mode={dialog.action} quote={"quote" in dialog ? dialog.quote : undefined} initialItem={"itemId" in dialog ? dialog.itemId : undefined}
      groups={[...groups,...(editingExample?sampleData?.groups??[]:[])]} items={[...realItems,...(editingExample?sampleData?.items??[]:[])]} quotes={realQuotes} vendorNames={vendors.map(vendor => vendor.name)} onClose={() => setDialog(null)} onSaved={(message, undo) => { setDialog(null); report(message, undo); }}
    />}
    {dialog?.action === "nudge" && <QuoteNudge event={event} quote={dialog.quote} covered={!!statusChange} onClose={() => { setDialog(null); setError(""); }} onSaved={report}
      onCloseRequest={() => action("close", dialog.quote)} recordEntry={entry=>applyQuoteExampleAction(event,dialog.quote,working=>addEventQuoteEntry(event,working,entry))} />}
    {statusChange && confirmation && <ServiceDialog title={confirmation.title} description={confirmation.detail} onClose={closeConfirmation}>
      {error && <p role="alert" className="mb-3 text-sm text-error">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={closeConfirmation}>Cancel</Button>
        <Button type="button" onClick={() => {
          try {
            const undo = applyQuoteExampleAction(event,statusChange.quote,working=>confirmQuoteStatus(event.id,working,statusChange.kind));
            closeConfirmation();
            if (statusChange.kind === "close") setDialog(null);
            report(confirmation.saved, undo);
          } catch (problem) { setError(problem instanceof Error ? problem.message : "Couldn’t update this quote."); }
        }}>{confirmation.button}</Button>
      </div>
    </ServiceDialog>}
    {booking && <ServiceDialog title={replacing ? "Replace this booking?" : "Book this quote?"} description={booking.item && bookingAmount !== undefined
      ? `${booking.item.name} will be marked Booked with ${booking.vendor} at ${formatBudgetMoney(bookingAmount, currency)}, the vendor will be added to the event, and the other quotes for this item will move to Archived as Not chosen.`
      : "Link a budget item and check the quoted amount before booking."}
      onClose={() => { setDialog(null); setError(""); }}>
      {replacing && <p className="mb-3 text-sm text-text-secondary">This replaces the booking with {booking.item?.vendor}. Confirm the change with the vendors.</p>}
      {error && <p role="alert" className="mb-3 text-sm text-error">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => { setDialog(null); setError(""); }}>Cancel</Button>
        <Button type="button" disabled={!booking.item || !booking.price || bookingAmount === undefined} onClick={() => {
          if (!booking.item || !booking.price) return;
          try {
            const undo = applyQuoteExampleAction(event,booking,working=>bookEventQuote(event.id,working.id,working.item!,working.price!,Boolean(replacing)));
            setDialog(null);
            report(`${booking.vendor} booked and added to this event.`, undo);
          } catch (problem) { setError(problem instanceof Error ? problem.message : "This quote couldn’t be booked."); }
        }}>{replacing ? "Replace booking" : "Accept and add to event"}</Button>
      </div>
    </ServiceDialog>}
  </div>;
}
