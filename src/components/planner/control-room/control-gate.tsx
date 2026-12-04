"use client";

import { useState } from "react";
import { ArrowLeft, Check, ChevronRight, Flag, Phone, Plus, Scan, Search, UsersRound } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { controlPostContacts, type ControlArea } from "@/lib/event-control-room";
import type { GateOperations } from "@/lib/control-room-gate";
import { defaultGateSettings, guestGatePin, type EventGuest, type GuestWorkspaceData } from "@/lib/event-guests";
import { guestArrivalGroup, guestCheckInCounts, guestGateBand, guestGateSide, guestGateTable, resolveGateCode, searchGateGuests } from "@/lib/guest-checkin";
import { cn } from "@/lib/utils/cn";
import { ControlQrScanner } from "./control-qr-scanner";

const bandColours: Record<string, string> = {
  Blue: "#4a7bd2", Green: "#37916a", Gold: "#c18b2e", Orange: "#d47228",
  Pink: "#c45c90", Purple: "#785cc0", Red: "#cc4b4b",
};

function GuestBand({ data, guest }: { data: GuestWorkspaceData; guest: EventGuest }) {
  const band = guestGateBand(data, guest);
  return <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-border-subtle bg-white px-2 py-1 text-[11px] font-medium text-text-secondary">
    {band && <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: bandColours[band] || "#838d86" }} />}
    {band ? `${band} band` : "No band"}
  </span>;
}

export const gateCheckInTitle = "Guest check-in";

export function ControlGateTile({ post, data, onOpen, disabled, reason, className }: { post: ControlArea; data: GuestWorkspaceData; onOpen: () => void; disabled?: boolean; reason?: string; className?: string }) {
  const counts = guestCheckInCounts(data.guests);
  return <section className={cn("overflow-hidden rounded-xl border border-[#d5e3d9] bg-[#f1f6f2]", className)}>
    <button type="button" disabled={disabled} aria-label={gateCheckInTitle} onClick={onOpen} className="group block h-full w-full px-3.5 py-3.5 text-left hover:bg-[#f5faf6] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary disabled:cursor-default disabled:hover:bg-transparent sm:px-4">
      <span className="flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-success-soft text-brand-primary"><UsersRound className="size-4" /></span>
        <span className="min-w-0 flex-1 text-sm font-semibold">{gateCheckInTitle}</span>
        {post.status === "help-now" && <span className="rounded-full bg-error-soft px-2 py-1 text-[10px] font-semibold text-error">Help now</span>}
        {!disabled && <ChevronRight className="size-4 shrink-0 text-brand-primary transition group-hover:translate-x-0.5" />}
      </span>
      <span className="mt-3 grid grid-cols-3 gap-1.5">
        {([[counts.checkedIn, "Checked in"], [counts.notYetIn, "Not yet in"], [counts.expected, "Expected"]] as const).map(([value, label]) =>
          <span key={label} className="min-w-0">
            <strong className="block text-2xl font-semibold tabular-nums leading-tight text-brand-primary sm:text-3xl">{value}</strong>
            <span className="block text-[10px] leading-4 text-text-secondary">{label}</span>
          </span>
        )}
      </span>
      <span className="mt-3 block border-t border-border-subtle pt-2 text-[11px] text-text-secondary">{counts.walkIns} {counts.walkIns === 1 ? "walk-in" : "walk-ins"}</span>
      {reason && <span className="mt-2 block text-[11px] leading-4 text-text-secondary">{reason}</span>}
    </button>
  </section>;
}

export function ControlGate({ eventId, post, gate, onBack, preview = false, onClearHelp }: { eventId: string; post: ControlArea; gate: GateOperations; onBack?: () => void; preview?: boolean; onClearHelp?: () => boolean }) {
  const { data, run } = gate;
  const [query, setQuery] = useState("");
  const [guestId, setGuestId] = useState("");
  const [selection, setSelection] = useState<string[]>([]);
  const [scanner, setScanner] = useState(false);
  const [walkIn, setWalkIn] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [limit, setLimit] = useState(12);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);
  const guest = data.guests.find(person => person.id === guestId);
  const matches = searchGateGuests(data.guests, query);
  const contacts = controlPostContacts(post);
  const allowWalkIns = (data.gateSettings ?? defaultGateSettings()).allowWalkIns;
  function select(person: EventGuest) {
    setGuestId(person.id);
    setSelection(person.checkedInAt ? [] : [person.id]);
    setFeedback(null);
    setWalkIn(false);
  }
  function requestHelp() {
    if (run({ kind: "support" })) setFeedback({ text: preview ? "Gate support marked in the preview." : "Gate support requested on the board." });
  }
  const helpRequested = post.status === "help-now";
  return <section aria-label={gateCheckInTitle} className="min-w-0 space-y-3 rounded-xl border border-border-subtle bg-[#f8faf7] p-3 sm:p-4">
    <header className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        {onBack && <Button variant="ghost" type="button" size="sm" aria-label="Back to board" onClick={onBack}><ArrowLeft className="size-4" /></Button>}
        <h3 className="text-base font-semibold">{gateCheckInTitle}</h3>
      </div>
      <Button type="button" size="sm" variant="outline" className="shrink-0" disabled={helpRequested} leadingIcon={<Flag className="size-4" />} onClick={requestHelp}>{helpRequested ? "Help requested" : "Help now"}</Button>
    </header>
    <div className="flex items-center gap-2">
      <div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-3 size-4 text-text-tertiary" /><Input aria-label="Find a guest" autoComplete="off" placeholder="Name, phone or PIN" value={query} className="pl-9" onChange={e => {
        setQuery(e.target.value); setGuestId(""); setLimit(12); setFeedback(null); setWalkIn(false);
      }} /></div>
      <Button type="button" variant="outline" size="sm" className="h-10 shrink-0" aria-expanded={scanner} onClick={() => { setScanner(!scanner); setFeedback(null); }} leadingIcon={<Scan className="size-4" />}>Scan</Button>
    </div>
    {scanner && <ControlQrScanner onClose={() => setScanner(false)} onRead={value => {
      setScanner(false);
      const person = resolveGateCode(data.guests, eventId, value);
      if (person) select(person);
      else setFeedback({ error: true, text: "This QR code doesn’t match a guest at this event. Try another code or search by PIN." });
    }} />}
    {feedback && <p role={feedback.error ? "alert" : "status"} className={cn("rounded-lg px-3 py-2 text-xs leading-5", feedback.error ? "bg-error-soft text-error" : "bg-success-soft text-success")}>{feedback.text}</p>}
    {allowWalkIns && <Button type="button" size="sm" variant="outline" className="h-auto min-h-10 w-full justify-start whitespace-normal py-2 text-left" aria-expanded={walkIn} leadingIcon={<Plus className="size-4 shrink-0" />} onClick={() => {
      setWalkIn(!walkIn);
      if (!walkIn) { setGuestId(""); setFeedback(null); }
    }}>Not on the list? Add as a walk-in.</Button>}
    {walkIn && allowWalkIns && <form className="space-y-3 rounded-xl border border-border-subtle bg-white p-3" onSubmit={e => {
      e.preventDefault();
      if (!run({ kind: "walk-in", name, phone })) return;
      setFeedback({ text: `${name.trim()} checked in as a walk-in.` });
      setWalkIn(false);
      setName(""); setPhone(""); setQuery("");
    }}>
      <Input label="Guest name" required maxLength={100} autoComplete="off" value={name} onChange={e => setName(e.target.value)} />
      <Input label="Phone" type="tel" optional value={phone} onChange={e => setPhone(e.target.value)} />
      <Button type="submit" size="sm" disabled={!name.trim()}>Add and check in</Button>
    </form>}
    {guest ? (
      <GuestArrivalCard key={guest.id} guest={guest} data={data} selection={selection} setSelection={setSelection} onClose={() => { setGuestId(""); setFeedback(null); }} checkIn={ids => {
        if (!run({ kind: "check-in", ids })) return;
        setFeedback({ text: ids.length === 1 ? "Guest checked in." : `${ids.length} guests checked in.` });
        setSelection(previous => previous.filter(id => !ids.includes(id)));
      }} />
    ) : !walkIn && <div>
      <p className="mb-2 text-[11px] font-medium text-text-secondary">{query.trim() ? `${matches.length} ${matches.length === 1 ? "match" : "matches"}` : "Guest list"}</p>
      <ul className="divide-y divide-border-subtle overflow-hidden rounded-xl border border-border-subtle bg-white">
        {matches.slice(0, limit).map(person => <li key={person.id}>
          <button type="button" onClick={() => select(person)} className="flex min-h-14 w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-[#f0f7f1] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary">
            <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold">{person.name}</span><span className="mt-0.5 block text-xs text-text-secondary">{guestGateTable(data, person)}{person.checkedInAt ? " · Checked in" : ""}</span></span>
            <GuestBand guest={person} data={data} /><ChevronRight className="size-3.5 shrink-0 text-text-tertiary" />
          </button>
        </li>)}
        {!matches.length && <li className="px-3 py-5 text-sm text-text-secondary">{query.trim() ? "No guests match that search." : "No arrivals on the list yet."}</li>}
      </ul>
      {matches.length > limit && <Button type="button" size="sm" variant="ghost" className="mt-1" onClick={() => setLimit(limit + 12)}>Show more guests</Button>}
    </div>}
    <div className="rounded-xl border border-border-subtle bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold">Gate support</p><Button type="button" size="sm" variant="outline" className="text-error" disabled={helpRequested} onClick={requestHelp}>{helpRequested ? "Help requested" : "Ask for help"}</Button></div>
      {helpRequested && post.helpOwner && <p className="mt-1 text-xs text-text-secondary">{post.helpOwner} is on it.</p>}
      {helpRequested && onClearHelp && <Button type="button" size="xs" variant="ghost" className="mt-1" onClick={() => { if (onClearHelp()) setFeedback({ text: "Gate support marked resolved." }); }}>Mark resolved</Button>}
      {contacts.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{contacts.map(contact => <a key={contact.id} href={preview ? undefined : `tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-border-subtle px-2.5 text-xs text-brand-primary"><Phone className="size-3" />{contact.name}</a>)}</div>}
    </div>
  </section>;
}

function GuestArrivalCard({ guest, data, selection, setSelection, onClose, checkIn }: {
  guest: EventGuest; data: GuestWorkspaceData; selection: string[]; setSelection: (ids: string[]) => void;
  onClose: () => void; checkIn: (ids: string[]) => void;
}) {
  const party = guestArrivalGroup(data, guest);
  const waiting = party.filter(person => !person.checkedInAt);
  const selected = waiting.filter(person => selection.includes(person.id)).map(person => person.id);
  const group = [guest.group, guestGateSide(guest)].filter((value, index, values) => value && values.indexOf(value) === index).join(" · ");
  return <article className="overflow-hidden rounded-xl border border-[#cbded0] bg-white">
    <div className="space-y-1.5 bg-[#eaf3eb] p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="min-w-0 grow break-words text-sm font-semibold">{guest.name}</h4>
        {guest.checkedInAt && <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[10px] font-semibold text-success"><Check className="size-3" />Checked in</span>}
      </div>
      <p className="break-words text-2xl font-semibold leading-tight tracking-tight text-brand-primary sm:text-3xl">{guestGateTable(data, guest)}</p>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-text-secondary">
        {group && <span>{group}</span>}<GuestBand data={data} guest={guest} /><span className="tabular-nums">PIN {guestGatePin(guest.id)}</span>
      </div>
    </div>
    <div className="space-y-2.5 p-3.5">
      {party.length > 1 && <fieldset>
        <legend className="mb-1 text-xs font-semibold">Who is here?</legend>
        {waiting.length > 1 && <button type="button" className="mb-1 inline-flex min-h-7 items-center text-xs font-semibold text-brand-primary underline underline-offset-2" onClick={() => setSelection(selected.length === waiting.length ? [] : waiting.map(person => person.id))}>{selected.length === waiting.length ? "Clear selection" : "Select everyone arriving"}</button>}
        {party.map(person => <div key={person.id} className="flex items-center gap-2 border-b border-border-subtle py-1.5 last:border-0">
          <label className="flex min-w-0 flex-1 items-center gap-2 py-1 text-xs">
            <input type="checkbox" disabled={Boolean(person.checkedInAt)} checked={Boolean(person.checkedInAt) || selected.includes(person.id)} className="size-4 shrink-0 accent-brand-primary" onChange={e => setSelection(e.target.checked ? [...selection, person.id] : selection.filter(id => id !== person.id))} />
            <span className="min-w-0 break-words">{person.name}{person.checkedInAt && <span className="block text-[10px] text-success">Checked in</span>}</span>
          </label>
          {!person.checkedInAt && <Button type="button" size="xs" variant="outline" aria-label={`Check in ${person.name}`} onClick={() => checkIn([person.id])}>Check in</Button>}
        </div>)}
      </fieldset>}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" onClick={onClose}>Guest list</Button>
        {party.length > 1 && selected.length > 0 && <Button type="button" size="sm" className="flex-1" onClick={() => checkIn(selected)}>{`Check in ${selected.length === waiting.length ? "all" : "selected"} (${selected.length})`}</Button>}
        {party.length === 1 && !guest.checkedInAt && <Button type="button" size="sm" className="flex-1" onClick={() => checkIn([guest.id])}>Check in</Button>}
      </div>
    </div>
  </article>;
}
