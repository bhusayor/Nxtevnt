"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Clock3, Eye, History, RotateCcw } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { agendaShiftAmount, agendaShiftPreview, type AgendaTimeChange } from "@/lib/agenda-shift";
import { agendaDateLabel, agendaDateTimeAt, agendaGroups, agendaTimeEditOffset, agendaTimeRange, agendaTracks, agendaWindow, clockLabel, eventAgenda, relativeAgendaDay, timeMinutes, type AgendaActivity, type AgendaTimeEdit, type AgendaTrack } from "@/lib/event-agenda";
import type { PlannerEvent } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";
import { AgendaTimeFields } from "./agenda-time-fields";
import { AgendaVisibilityBadge } from "./agenda-views";

const presets = [5, 10, 15, 20, 30, 45, 60];
type MoveMode = "offset" | "start";
type Picking = "rows" | "day" | "from" | "schedule";
export type AgendaShiftSelection = { anchor?: string; date?: string; offset?: number };
const activityCount = (count: number) => `${count} ${count === 1 ? "activity" : "activities"}`;

function canShift(item: AgendaActivity) { return timeMinutes(item.time) >= 0; }

function fromActivity(rows: AgendaActivity[], id: string) {
  const index = rows.findIndex((item) => item.id === id);
  return index < 0 ? [] : rows.slice(index).map((item) => item.id);
}

const panelLink = "scroll-mt-24 rounded-2xl border border-border-subtle bg-white";
export function AgendaShiftPanel({ event, track, selection, error, onCancel, onCommit }: {
  event: PlannerEvent; track: AgendaTrack; selection: AgendaShiftSelection; error?: string;
  onCancel: () => void; onCommit: (ids: Set<string>, delta: number, reason: string) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.scrollIntoView({ block: "start" });
    panel.current?.focus({ preventScroll: true });
  }, []);
  const all = eventAgenda(event);
  const rows = all.filter((item) => item.agenda.track === track);
  const timed = rows.filter(canShift);
  const dates = agendaGroups(timed).map((group) => group.date);
  const [picking, setPicking] = useState<Picking>(selection.anchor ? "from" : selection.offset ? "schedule" : "rows");
  const [day, setDay] = useState(selection.date && dates.includes(selection.date) ? selection.date : dates.includes(event.date) ? event.date : dates[0] || "");
  const [ids, setIds] = useState<string[]>(() => selection.anchor ? fromActivity(timed, selection.anchor) : selection.offset ? timed.map((item) => item.id) : []);
  const [moveMode, setMoveMode] = useState<MoveMode>("offset");
  const [direction, setDirection] = useState<1 | -1>(selection.offset && selection.offset < 0 ? -1 : 1);
  const [minutes, setMinutes] = useState(String(Math.abs(selection.offset ?? 15)));
  const [timeEdit, setTimeEdit] = useState<AgendaTimeEdit>();
  const [reason, setReason] = useState("");
  const [alsoMove, setAlsoMove] = useState<AgendaTrack[]>([]);
  const selected = new Set(ids);
  const chosen = timed.filter((item) => selected.has(item.id));
  const range = agendaWindow(chosen);
  const units = Number(minutes);
  const validMinutes = Number.isSafeInteger(units) && units > 0 && units <= 3650 * 1440;
  const delta = !range ? 0 : moveMode === "offset" ? (validMinutes ? direction * units : 0) : timeEdit ? agendaTimeEditOffset(range, timeEdit) : 0;
  const projectedRange = range && Number.isFinite(delta) ? { start: range.start + delta, end: range.end + delta } : range;
  const newStart = projectedRange && agendaDateTimeAt(projectedRange.start);
  const newEnd = projectedRange && agendaDateTimeAt(projectedRange.end);
  const shiftRelated = (picking === "day" || picking === "schedule") && chosen.length > 0 && track === "program";
  const candidates = all.filter((item) => item.agenda.track !== "program" && canShift(item) && (picking === "schedule" || item.agenda.date === day));
  const related = (["vendor", "ready"] as const).filter((area) => candidates.some((item) => item.agenda.track === area));
  const relatedItems = shiftRelated ? candidates.filter((item) => alsoMove.includes(item.agenda.track)) : [];
  const targets = new Set([...chosen, ...relatedItems].map((item) => item.id));
  const { previews, conflicts } = agendaShiftPreview(event, targets, delta);
  const conflictsById = new Map([...conflicts.values()].flat().map((item) => [item.id, item]));
  const canSave = targets.size > 0 && previews.size === targets.size;
  const clientCount = [...previews.values()].filter(({ agenda }) => ["client", "guests", "priority"].includes(agenda.visibility) && (agenda.track !== "ready" || event.agendaSharing?.readyPublishedAt)).length;
  const guestCount = [...previews.values()].filter(({ agenda }) => agenda.track === "program" && agenda.visibility === "guests").length;

  function chooseDay(date: string) {
    setPicking("day");
    setDay(date);
    setAlsoMove([]);
    setIds(timed.filter((item) => item.agenda.date === date).map((item) => item.id));
    setTimeEdit(undefined);
  }
  function pick(item: AgendaActivity) {
    if (picking === "from") {
      setIds(fromActivity(timed, item.id));
      setTimeEdit(undefined);
      setPicking("rows");
      return;
    }
    setPicking("rows");
    setAlsoMove([]);
    setIds((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id]);
  }
  function includeCollisions() {
    const overlapIds = [...conflictsById.values()].filter((item) => item.agenda.track === track).map((item) => item.id);
    setIds([...new Set([...ids, ...overlapIds])]);
    if (!relatedItems.length) setPicking("rows");
    if (moveMode === "start") {
      setMoveMode("offset");
      setDirection(delta < 0 ? -1 : 1);
      setMinutes(String(Math.abs(delta)));
    }
  }
  function clear() { setIds([]); setPicking("rows"); setAlsoMove([]); setTimeEdit(undefined); }

  return <div ref={panel} tabIndex={-1} aria-label="Choose activities to shift" className="scroll-mt-20 space-y-3 focus:outline-none">
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border-subtle bg-white px-3 py-2.5 sm:px-4">
      <p className="mr-1 text-sm font-semibold">Choose what to move</p>
      <Button type="button" size="sm" variant={picking === "day" ? "primary" : "outline"} onClick={() => chooseDay(day)}>Whole day</Button>
      <Button type="button" size="sm" variant={picking === "from" ? "primary" : "outline"} aria-pressed={picking === "from"} onClick={() => { setPicking("from"); setIds([]); setAlsoMove([]); }}>From a time onwards</Button>
      <Button type="button" size="sm" variant="ghost" disabled={!ids.length && picking === "rows"} onClick={clear}>Clear</Button>
      <span className="ml-auto whitespace-nowrap text-xs font-medium text-brand-primary" aria-live="polite">{targets.size} selected</span>
    </div>
    {targets.size > 0 && <a href="#agenda-shift-settings" className="inline-block px-1 text-xs font-semibold text-brand-primary underline underline-offset-2 xl:hidden">Go to shift settings</a>}
    {picking === "day" && dates.length > 1 && <div className="max-w-64"><Select ariaLabel="Day to move" value={day} onValueChange={chooseDay} options={dates.map((date) => ({ value: date, label: agendaDateLabel(date) }))} /></div>}
    {picking === "schedule" && <p role="status" className="px-1 text-xs leading-5 text-text-secondary">The event start time changed. Preview the same move for the programme, or choose different activities.</p>}
    {picking === "from" && <p role="status" className="px-1 text-xs leading-5 text-text-secondary">Choose the first activity to move. Every timed activity after it is selected too.</p>}
    <div className="grid min-w-0 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(265px,312px)]">
      <div id="agenda-shift-activities" className={cn(panelLink, "min-w-0 overflow-hidden xl:col-start-1 xl:row-start-1")}>
        {agendaGroups(rows).map(({ date, items }) => <section key={date} className="border-b border-border-subtle last:border-0">
          <header className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-border-subtle bg-background-subtle px-4 py-3">
            <h3 className="text-xs font-semibold">{agendaDateLabel(date)}</h3><span className="text-[0.6875rem] text-text-secondary">{relativeAgendaDay(date, event.date)}</span><span className="ml-auto text-[0.6875rem] text-text-secondary">{items.filter((item) => selected.has(item.id)).length} of {items.length} selected</span>
          </header>
          <ul className="divide-y divide-border-subtle">{items.map((item) => {
            const moved = previews.get(item.id);
            const overlaps = conflicts.get(item.id);
            return <li key={item.id} className={cn(selected.has(item.id) && "bg-[#edf4ef]")}>
              <label className={cn("grid grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[1rem_minmax(7rem,1fr)_minmax(7rem,1fr)]", canShift(item) ? "cursor-pointer hover:bg-brand-primary/5" : "opacity-65")}>
                <input type="checkbox" aria-label={`${picking === "from" ? "Shift from" : "Select"} ${item.title}`} checked={selected.has(item.id)} disabled={!canShift(item)} onChange={() => pick(item)} className="mt-0.5 size-4 accent-brand-primary" />
                <span className="min-w-0"><span className="block break-words text-sm font-medium">{item.title}</span><span className="mt-1.5 inline-flex"><AgendaVisibilityBadge value={item.agenda.visibility} /></span></span>
                <span className="col-start-2 text-xs leading-5 tabular-nums sm:col-start-3">
                  {moved ? <><del className="block text-text-tertiary">{agendaTimeRange(item)}</del><strong className="block text-brand-primary">{agendaTimeRange(moved)}</strong>{moved.agenda.date !== date && <span className="block text-text-secondary">{agendaDateLabel(moved.agenda.date)}</span>}</> : <span className="text-text-secondary">{agendaTimeRange(item)}</span>}
                  {overlaps && <span className="mt-1 block text-[#815e23]">Overlaps {overlaps.map((other) => other.title).join(", ")}</span>}
                </span>
              </label>
            </li>;
          })}</ul>
        </section>)}
      </div>
      <aside id="agenda-shift-settings" className={cn(panelLink, "p-4 xl:sticky xl:top-4 xl:col-start-2 xl:row-start-1")} aria-label="Shift settings">
        <div className="flex items-start justify-between gap-2"><div><h3 className="text-sm font-semibold">Shift times</h3><p className="mt-1 text-xs leading-5 text-text-secondary">Review the new times before saving.</p></div><Clock3 className="mt-0.5 size-4 shrink-0 text-brand-primary" /></div>
        <div className="mt-3 flex w-fit flex-wrap gap-1 rounded-lg bg-background-subtle p-1" role="group" aria-label="How to move selected activities">
          {([["offset", "Move by"], ["start", "New start time"]] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={moveMode === value} onClick={() => { setMoveMode(value); setTimeEdit(undefined); }} className={cn("rounded-md px-2.5 py-1.5 text-xs font-medium", moveMode === value ? "bg-white text-brand-primary shadow-sm" : "text-text-secondary")}>{label}</button>)}
        </div>
        {moveMode === "offset" ? <div className="mt-3 space-y-2.5">
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-border-subtle bg-background-subtle p-1" role="group" aria-label="Move earlier or later">
            {([{ label: "Earlier", value: -1, Icon: ArrowLeft }, { label: "Later", value: 1, Icon: ArrowRight }] as const).map(({ label, value, Icon }) => (
              <button key={value} type="button" aria-pressed={direction === value} onClick={() => setDirection(value)} className={cn("flex min-h-9 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold", direction === value ? "bg-brand-primary text-white" : "text-text-secondary hover:bg-white")}>
                <Icon className="size-3.5" aria-hidden="true" />{label}
              </button>
            ))}
          </div>
          <div className="relative">
            <Input id="agenda-move-minutes" type="number" inputMode="numeric" label="How many minutes?" min={1} max={3650 * 1440} step={1}
              value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="Enter minutes" className="pr-16 tabular-nums" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 text-xs font-medium text-text-secondary">min</span>
          </div>
          <div role="group" aria-label="Quick picks">
            <p className="mb-1.5 text-[0.6875rem] text-text-secondary">Quick picks</p>
            <div className="grid grid-cols-7 gap-1">
              {presets.map((value) => <button key={value} type="button" aria-pressed={validMinutes && units === value} aria-label={`${value} minutes`} onClick={() => setMinutes(String(value))} className={cn("min-h-8 min-w-0 rounded-lg border px-1 text-xs font-medium tabular-nums", validMinutes && units === value ? "border-brand-primary/45 bg-[#edf4ef] text-brand-primary" : "border-border-subtle text-text-secondary hover:bg-background-subtle")}>{value}</button>)}
            </div>
          </div>
          {newStart && newEnd && canSave && <div aria-live="polite" className="rounded-lg bg-[#edf4ef] px-3 py-2.5 text-xs leading-5 text-brand-primary">
            <p className="font-semibold">{activityCount(chosen.length)} · {agendaShiftAmount(delta)}</p>
            <p className="tabular-nums">{clockLabel(timeMinutes(newStart.time))}{newStart.date !== newEnd.date ? ` on ${agendaDateLabel(newStart.date)}` : ""} to {clockLabel(timeMinutes(newEnd.time))}{newStart.date !== newEnd.date ? ` on ${agendaDateLabel(newEnd.date)}` : ""}</p>
          </div>}
        </div> : <div className="mt-3">
          <AgendaTimeFields window={projectedRange} edit={timeEdit} labels={["New start time", "New end time"]} onEdit={setTimeEdit} />
        </div>}
        {shiftRelated && related.length > 0 && <fieldset className="mt-3 space-y-1.5 border-t border-border-subtle pt-3">
          <legend className="sr-only">Other timelines</legend><p className="text-xs font-semibold">{picking === "schedule" ? "Apply the same move to" : "Apply the same move on this day to"}</p>
          {related.map((area) => <label key={area} className="flex items-center gap-2 text-xs text-text-secondary"><input type="checkbox" checked={alsoMove.includes(area)} onChange={() => setAlsoMove((current) => current.includes(area) ? current.filter((value) => value !== area) : [...current, area])} className="size-4 accent-brand-primary" />{agendaTracks[area].title}</label>)}
        </fieldset>}
        {chosen.length > 0 && previews.size > 0 && <details className="mt-3 rounded-lg border border-border-subtle px-2.5 py-2 text-xs xl:hidden">
          <summary className="cursor-pointer font-medium text-brand-primary">Preview selected times</summary>
          <ul className="mt-1 divide-y divide-border-subtle">{chosen.map((item) => {
            const moved = previews.get(item.id);
            return moved && <li key={item.id} className="py-2 leading-5"><p className="font-medium">{item.title}</p><del className="text-text-tertiary">{agendaTimeRange(item)}</del><strong className="block text-brand-primary">{agendaTimeRange(moved)}{moved.agenda.date !== item.agenda.date ? ` · ${agendaDateLabel(moved.agenda.date)}` : ""}</strong></li>;
          })}</ul>
        </details>}
        {relatedItems.length > 0 && <details className="mt-2 rounded-lg border border-border-subtle px-2.5 py-2 text-xs">
          <summary className="cursor-pointer font-medium text-brand-primary">Preview {activityCount(relatedItems.length)} on other timelines</summary>
          <ul className="mt-1 divide-y divide-border-subtle">{relatedItems.map((item) => {
            const moved = previews.get(item.id);
            const overlaps = conflicts.get(item.id);
            return <li key={item.id} className="space-y-0.5 py-2 leading-5">
              <p className="font-medium">{item.title}</p>
              <p className="text-text-secondary">{agendaTracks[item.agenda.track].title} · {agendaDateLabel(item.agenda.date)}</p>
              <p>{moved ? <><del className="text-text-tertiary">{agendaTimeRange(item)}</del><strong className="mt-0.5 block text-brand-primary">{agendaTimeRange(moved)}{moved.agenda.date !== item.agenda.date ? ` · ${agendaDateLabel(moved.agenda.date)}` : ""}</strong></> : agendaTimeRange(item)}</p>
              {overlaps && <p className="text-[#815e23]">Overlaps {overlaps.map((other) => other.title).join(", ")}</p>}
            </li>;
          })}</ul>
        </details>}
        {conflictsById.size > 0 && <div role="status" className="mt-3 rounded-lg bg-[#fbf4e5] p-2.5 text-xs leading-5 text-[#795923]">
          <p className="flex items-start gap-1.5"><AlertCircle className="mt-0.5 size-3.5 shrink-0" />{activityCount(conflictsById.size)} would overlap with this move.</p>
          {[...conflictsById.values()].some((item) => item.agenda.track === track) && <button type="button" onClick={includeCollisions} className="ml-5 font-semibold underline underline-offset-2">Select them too</button>}
          {[...conflictsById.values()].some((item) => item.agenda.track !== track) && <p className="ml-5">Check times in the other selected timelines.</p>}
        </div>}
        <div className="mt-3 space-y-2.5 border-t border-border-subtle pt-3">
          <Input label="Reason (optional)" value={reason} maxLength={240} placeholder="e.g. Couple running late" onChange={(e) => setReason(e.target.value)} />
          {previews.size > 0 && <p className="flex gap-1.5 text-xs leading-5 text-text-secondary"><Eye className="mt-1 size-3.5 shrink-0" /><span>{clientCount ? `The client preview updates ${activityCount(clientCount)} immediately.` : "No activities in the client preview will change."}{guestCount > 0 && ` ${activityCount(guestCount)} marked Guest facing for the guest website.`}</span></p>}
          {error && <p role="alert" className="text-xs text-error">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
            <Button type="button" size="sm" disabled={!canSave} onClick={() => onCommit(targets, delta, reason)}>{canSave ? `Move ${activityCount(targets.size)} ${agendaShiftAmount(delta)}` : !range ? "Select activities first" : moveMode === "offset" && !validMinutes ? "Enter a whole number of minutes" : "Choose a different time"}</Button>
          </div>
        </div>
        <a href="#agenda-shift-activities" className="mt-3 inline-block text-xs font-semibold text-brand-primary underline underline-offset-2 xl:hidden">Back to activities</a>
      </aside>
    </div>
  </div>;
}

export function AgendaChangeHistory({ history, track, timeZone }: { history: AgendaTimeChange[]; track: AgendaTrack; timeZone?: string }) {
  const [open, setOpen] = useState(false);
  const changes = history.filter((entry) => entry.tracks[track]).slice().reverse();
  const latest = changes.find((entry) => !entry.undoneAt);
  if (!changes.length) return null;
  function timestamp(at: string) {
    return new Intl.DateTimeFormat("en-NG", { timeZone: timeZone || "Africa/Lagos", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(at));
  }
  return <div className={cn("relative max-w-full", open && "basis-full sm:basis-auto")} onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-white px-2.5 py-1 text-[0.6875rem] font-medium text-text-secondary hover:text-brand-primary"><History className="size-3.5" />{latest ? `Moved ${agendaShiftAmount(latest.minutes)} · ${timestamp(latest.at)}` : "Time change history"}</button>
    {open && <div className="left-0 top-full z-20 mt-2 w-full max-w-[19rem] rounded-xl sm:absolute sm:w-76 border border-border-subtle bg-white p-3 shadow-lg">
      <h3 className="text-xs font-semibold">Time change history</h3>
      <ul className="mt-1 max-h-72 divide-y divide-border-subtle overflow-y-auto">{changes.map((entry) => <li key={entry.id} className="py-2 text-xs leading-5">
        <p className="font-medium">{activityCount(entry.tracks[track] ?? 0)} · {agendaShiftAmount(entry.minutes)}{entry.undoneAt ? " · Undone" : ""}</p>
        <p className="text-text-secondary">{entry.by} · {timestamp(entry.at)}</p>
        {entry.reason && <p className="mt-1 break-words text-text-secondary">{entry.reason}</p>}
      </li>)}</ul>
    </div>}
  </div>;
}

export function AgendaShiftNotice({ message, onUndo }: { message: string; onUndo: () => void }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce7de] bg-white px-4 py-2 text-brand-primary">
    <p role="status" className="text-xs font-medium">{message}</p>
    <Button type="button" size="sm" variant="outline" leadingIcon={<RotateCcw className="size-3.5" />} onClick={onUndo}>Undo</Button>
  </div>;
}
