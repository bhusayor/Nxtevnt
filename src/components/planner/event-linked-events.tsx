"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, CalendarDays, Link2, MapPin, UsersRound, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_LINKED_EVENTS, formatEventDate, formatEventPlace, isCustomCover, linkedPlannerEvents, setPlannerEventLinks, usePlannerEvents, type PlannerEvent } from "@/lib/planner-events";
import { eventDayOffset, localEventToday } from "@/lib/event-weather";
import { cn } from "@/lib/utils/cn";

export function EventLinkedEvents({ event }: { event: PlannerEvent }) {
  const events = usePlannerEvents();
  const linked = linkedPlannerEvents(event, events);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const candidates = events.filter((item) => item.stage !== "prospect" && item.id !== event.id && `${item.name} ${item.type} ${item.clientName}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const atCapacity = (item: PlannerEvent) => {
    const links = linkedPlannerEvents(item, events);
    return links.length >= MAX_LINKED_EVENTS && !links.some(link => link.id === event.id);
  };
  return <section aria-labelledby="linked-events-heading" className="overflow-hidden rounded-2xl border border-border-subtle bg-white">
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle p-5 sm:p-6"><div><h2 id="linked-events-heading" className="text-lg font-semibold">Linked events {linked.length > 0 && <span className="ml-1 text-sm font-normal text-text-secondary">{linked.length}</span>}</h2><p className="mt-1 text-sm leading-6 text-text-secondary">Related celebrations stay connected while keeping their own plans.</p></div>
      <Dialog.Root open={open} onOpenChange={(next) => { if (next) { setSelected(linked.map((item) => item.id)); setSearch(""); setError(""); } setOpen(next); }}><Dialog.Trigger asChild><Button type="button" variant="outline" size="sm" leadingIcon={<Link2 className="size-4" aria-hidden="true" />}>{linked.length ? "Manage links" : "Link events"}</Button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-[#10231a]/55 backdrop-blur-[2px]" /><Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[85dvh] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white shadow-[var(--shadow-lg)] focus:outline-none"><header className="flex items-start justify-between gap-3 border-b border-border-subtle p-5"><div><Dialog.Title className="text-lg font-semibold">Link related events</Dialog.Title><Dialog.Description className="mt-2 text-sm leading-6 text-text-secondary">Choose events to connect with {event.name}. Link up to {MAX_LINKED_EVENTS} events. Their tasks and budgets stay separate.</Dialog.Description></div><Dialog.Close asChild><button type="button" aria-label="Close linked events" className="flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-background-subtle"><X className="size-4" aria-hidden="true" /></button></Dialog.Close></header><div className="p-5 pb-3"><Input label="Find an event" type="search" value={search} onChange={(change) => setSearch(change.target.value)} /></div><div className="min-h-0 overflow-y-auto px-5"><div className="divide-y divide-border-subtle">{candidates.map((item) => <label key={item.id} className="flex cursor-pointer items-start gap-3 py-4"><input type="checkbox" title={atCapacity(item) ? "Already has 3 linked events" : undefined} checked={selected.includes(item.id)} disabled={!selected.includes(item.id) && (selected.length >= MAX_LINKED_EVENTS || atCapacity(item))} onChange={() => { setSelected((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : current.length < MAX_LINKED_EVENTS ? [...current, item.id] : current); setError(""); }} className="mt-1 size-4 shrink-0 accent-brand-primary disabled:cursor-not-allowed disabled:opacity-40" /><span className="min-w-0"><span className="block break-words text-sm font-semibold">{item.name}</span><span className="mt-1 block text-xs text-text-secondary">{item.type} · {formatEventDate(item.date)}{item.cancelledAt ? " · Cancelled" : ""}{atCapacity(item) ? " · Link limit reached" : ""}</span></span></label>)}</div>{!candidates.length && <p className="py-8 text-center text-sm text-text-secondary">{events.length > 1 ? "No events match your search." : "Create another event to link it here."}</p>}</div><footer className="border-t border-border-subtle p-5">{error && <p role="alert" className="mb-3 text-sm text-error">{error}</p>}<div className="flex items-center justify-between gap-3"><p className="text-xs text-text-secondary">{selected.length} / {MAX_LINKED_EVENTS} selected</p><div className="flex gap-2"><Dialog.Close asChild><Button type="button" variant="ghost">Cancel</Button></Dialog.Close><Button type="button" disabled={selected.length > MAX_LINKED_EVENTS} onClick={() => { try { setPlannerEventLinks(event.id, selected); setOpen(false); } catch (failure) { setError(failure instanceof Error ? failure.message : "Couldn’t save these links. Please try again."); } }}>Save links</Button></div></div></footer></Dialog.Content></Dialog.Portal></Dialog.Root>
    </header>
    {linked.length ? <ul className={cn("grid gap-4 p-4 sm:p-5", linked.length === 2 && "lg:grid-cols-2", linked.length >= 3 && "lg:grid-cols-3")}>{linked.map((item) => {
      const days = eventDayOffset(item.date, localEventToday(item.timeZone));
      const countdown = item.cancelledAt ? "Cancelled" : !Number.isFinite(days) ? "Date to be confirmed" : days < 0 ? "Event day passed" : days === 0 ? "Today" : days === 1 ? "1 day to go" : `${days} days to go`;
      const single = linked.length === 1;
      return <li key={item.id} className="min-w-0">
        <Link href={`/planner/events/${encodeURIComponent(item.id)}`} aria-label={`View event: ${item.name}`} className={cn("group grid h-full overflow-hidden rounded-xl border border-[#e0e6dd] bg-[#fcfdf9] transition-colors hover:border-brand-primary/40 focus-visible:outline-2 focus-visible:outline-brand-primary", single ? "sm:min-h-[200px] sm:grid-cols-[200px_minmax(0,1fr)]" : "sm:h-[260px] sm:grid-cols-[40%_minmax(0,1fr)]")}>
          <div className="relative min-h-44 bg-[#e6ece3]">
            <Image src={item.image || '/images/auth/wedding-reception.jpg'} alt={`${item.name} event cover`} fill unoptimized={isCustomCover(item.image || '')} sizes={single ? "(min-width: 640px) 200px, 100vw" : "(min-width: 1024px) 20vw, 100vw"} className="object-cover" />
            <span className="absolute inset-0 bg-linear-to-t from-black/50 to-transparent" aria-hidden="true" />
            <span className="absolute bottom-3 left-3 right-3 w-fit max-w-[calc(100%-1.5rem)] rounded-xl border border-white/30 bg-white/95 px-2 py-1 text-[11px] font-semibold leading-4 text-text-primary">{countdown}</span>
          </div>
          <div className={cn("flex min-w-0 flex-col p-4", single && "sm:p-5")}>
            <p className="text-[10px] font-semibold uppercase leading-4 tracking-wider text-[#8c7951]">Linked celebration</p>
            <h3 title={item.name} className="mt-1 line-clamp-2 text-sm font-semibold leading-5 group-hover:text-brand-primary">{item.name}</h3>
            <p className="mt-1 truncate text-xs leading-4 text-text-secondary">{item.type}</p>
            <div className={cn("mt-auto border-t border-border-subtle pt-3", single && "mt-5 flex flex-col gap-3 sm:mt-auto sm:flex-row sm:items-center sm:justify-between")}>
              <dl className={cn("flex min-w-0 text-xs leading-4 text-text-secondary", single ? "flex-wrap gap-x-5 gap-y-2" : "flex-col gap-1.5")}>
                <div className="flex min-w-0 items-start gap-1.5"><CalendarDays className="size-3.5 shrink-0" aria-hidden="true" /><dt className="sr-only">Date</dt><dd>{item.date ? formatEventDate(item.date, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Date to be confirmed'}</dd></div>
                <div className="flex min-w-0 items-start gap-1.5"><MapPin className="size-3.5 shrink-0" aria-hidden="true" /><dt className="sr-only">Place</dt><dd className="line-clamp-2 break-words" title={formatEventPlace(item)}>{formatEventPlace(item)}</dd></div>
                <div className="flex min-w-0 items-start gap-1.5"><UsersRound className="size-3.5 shrink-0" aria-hidden="true" /><dt className="sr-only">Guest count</dt><dd>{item.guestCount ? `${Number(item.guestCount).toLocaleString('en-NG')} guests` : 'Guest count not set'}</dd></div>
              </dl>
              <span className={cn("inline-flex min-h-8 w-fit shrink-0 items-center gap-2 rounded-lg bg-brand-primary px-3 text-xs font-semibold text-white", !single && "mt-3")}>View event<ArrowRight className="size-3.5" aria-hidden="true" /></span>
            </div>
          </div>
        </Link>
      </li>;
    })}</ul> : <div className="flex min-h-40 flex-col items-center justify-center gap-3 p-6 text-center"><CalendarDays className="size-7 text-text-tertiary" aria-hidden="true" /><p className="text-sm font-medium text-text-secondary">No linked events</p></div>}
  </section>;
}
