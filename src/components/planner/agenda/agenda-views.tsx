"use client";

import { useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Copy, Pencil, Plus, Trash2 } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { agendaDateLabel, agendaGroups, agendaTimeRange, agendaTracks, agendaVisibilities, clockLabel, relativeAgendaDay, setupStatuses, shiftAgendaDate, timeMinutes, validAgendaDate, type AgendaActivity, type AgendaTrack, type AgendaVisibility, type SetupStatus } from "@/lib/event-agenda";
import { cn } from "@/lib/utils/cn";
import { agendaHourlyRangeDays, calendarDayActivities, calendarRangeDates, type AgendaHourlyRange } from "@/lib/agenda-calendar";
import { AgendaDayGrid } from "./agenda-day-grid";

export function AgendaVisibilityBadge({ value }: { value: AgendaVisibility }) { const tones = { planner: "bg-[#f1eafb] text-[#76549a]", client: "bg-[#edf3fb] text-[#547aa3]", guests: "bg-[#edf5ef] text-[#4f795d]", priority: "bg-[#faf3df] text-[#9a7c35]", vendors: "bg-[#fbefe3] text-[#a47b4d]" }; return <span className={cn("inline-flex whitespace-nowrap rounded-full px-2 py-1 text-[0.625rem] font-medium", tones[value])}>{agendaVisibilities[value]}</span>; }
export function SetupStatusBadge({ value }: { value: SetupStatus }) { return <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1 text-[0.625rem]", value === "completed" ? "bg-[#edf5ef] text-[#4f795d]" : value === "confirmed" ? "bg-[#edf3fb] text-[#547aa3]" : value === "needs-attention" ? "bg-error-soft text-error" : value === "delayed" || value === "in-progress" ? "bg-[#faf3df] text-[#9a7c35]" : "bg-[#f1f3f2] text-text-secondary")}><span className="size-1.5 rounded-full bg-current opacity-60" />{setupStatuses[value]}</span>; }
export type AgendaActions = { onEdit: (item: AgendaActivity) => void; onDuplicate: (item: AgendaActivity) => void; onDelete: (item: AgendaActivity) => void; onStatus: (item: AgendaActivity, status: SetupStatus) => void; onShiftFrom?: (item: AgendaActivity) => void; disabled?: boolean };

function RowMenu({ item, actions }: { item: AgendaActivity; actions: AgendaActions }) { return <ActionMenu label={`Actions for ${item.title}`} items={[{ label: item.agenda.track === "vendor" ? "Edit setup task" : "Edit activity", icon: <Pencil />, disabled: actions.disabled, onSelect: () => actions.onEdit(item) }, { label: "Duplicate activity", icon: <Copy />, disabled: actions.disabled, onSelect: () => actions.onDuplicate(item) }, ...(actions.onShiftFrom ? [{ label: "Shift from here", icon: <Clock3 />, disabled: actions.disabled || timeMinutes(item.time) < 0, onSelect: () => actions.onShiftFrom?.(item) }] : []), ...(item.agenda.track === "vendor" && item.agenda.setupStatus !== "completed" ? [{ label: "Mark setup completed", icon: <Check />, disabled: actions.disabled, onSelect: () => actions.onStatus(item, "completed") }] : []), { label: "Delete activity", icon: <Trash2 />, disabled: actions.disabled, destructive: true, onSelect: () => actions.onDelete(item) }]} />; }
const headers: Record<AgendaTrack, string[]> = { program: ["Time", "Activity", "Location", "Personnel", "Client involvement", "Visibility", "Description"], vendor: ["Time", "Vendor / team", "Setup activity", "Location / area", "Responsible", "Visibility", "Status", "Notes"], ready: ["Time", "Activity", "Person / group", "Location", "Responsible", "Visibility", "Notes"] };
export function AgendaTable({ items, track, eventDate, conflicts = new Set<string>(), actions, internal = true }: { items: AgendaActivity[]; track: AgendaTrack; eventDate: string; conflicts?: Set<string>; actions?: AgendaActions; internal?: boolean }) {
  const [collapsed, setCollapsed] = useState<string[]>([]);
  return <div className="overflow-x-auto rounded-2xl border border-border-subtle bg-white"><table className="w-full min-w-[1050px] border-collapse text-left"><caption className="sr-only">{agendaTracks[track].title}, grouped by date</caption><thead><tr className="border-b border-border-subtle bg-[#fafbf9]">{headers[track].map((header) => <th key={header} scope="col" className="px-4 py-3.5 text-[0.625rem] font-medium uppercase tracking-wide text-text-tertiary">{header}</th>)}{actions && <th scope="col" className="px-2"><span className="sr-only">Actions</span></th>}</tr></thead><tbody>{agendaGroups(items).map(({ date, items: dayItems }) => <AgendaDateRows key={date} date={date} items={dayItems} track={track} eventDate={eventDate} collapsed={collapsed.includes(date)} onToggle={() => setCollapsed((current) => current.includes(date) ? current.filter((value) => value !== date) : [...current, date])} conflicts={conflicts} actions={actions} internal={internal} />)}</tbody></table></div>;
}
function AgendaDateRows({ date, items, track, eventDate, collapsed, onToggle, conflicts, actions, internal }: { date: string; items: AgendaActivity[]; track: AgendaTrack; eventDate: string; collapsed: boolean; onToggle: () => void; conflicts: Set<string>; actions?: AgendaActions; internal: boolean }) {
  const cell = "px-4 py-4 text-xs leading-5 text-text-secondary align-top";
  const text = (value?: string) => value || "—";
  function title(item: AgendaActivity) { return actions ? <button type="button" className="text-left font-medium text-text-primary hover:text-brand-primary hover:underline" onClick={() => actions.onEdit(item)}>{item.title}</button> : <span className="font-medium text-text-primary">{item.title}</span>; }
  function notes(item: AgendaActivity) { return <div className="max-w-60 whitespace-pre-wrap break-words"><p>{text(item.agenda.externalDescription)}</p>{internal && item.agenda.internalNotes && <p className="mt-2 border-l-2 border-border-subtle pl-2 text-[0.625rem] leading-5 text-text-tertiary"><span className="font-semibold">Private · </span>{item.agenda.internalNotes}</p>}</div>; }
  return <><tr className="border-b border-border-subtle bg-[#fcfaf6]"><td colSpan={headers[track].length + (actions ? 1 : 0)}><button type="button" aria-expanded={!collapsed} onClick={onToggle} className="flex w-full items-center gap-2.5 px-4 py-3 text-left"><ChevronDown className={cn("size-3.5 text-[#a08760] transition-transform", collapsed && "-rotate-90")} /><span className="text-xs font-semibold text-text-primary">{agendaDateLabel(date)}</span><span className="rounded bg-[#f3ebde] px-2 py-1 text-[0.5625rem] font-medium uppercase tracking-wide text-[#9b815b]">{relativeAgendaDay(date, eventDate)}</span><span className="text-[0.625rem] text-text-tertiary">{items.length} {items.length === 1 ? "activity" : "activities"}</span></button></td></tr>{!collapsed && items.map((item) => <tr key={item.id} className="border-b border-border-subtle last:border-b-0 hover:bg-[#fdfefd]"><td className={cn(cell, "w-36")}><p className="text-[0.6875rem] leading-5 text-text-primary">{agendaTimeRange(item)}</p><p className="mt-1 text-[0.625rem] text-text-tertiary">{item.agenda.duration} min</p>{conflicts.has(item.id) && <span title="This timing overlaps another activity in the programme or for the same responsible person/team." className="mt-1 inline-flex items-center gap-1 text-[0.625rem] text-[#a17b36]"><AlertCircle className="size-3" />Timing overlap</span>}</td>{track === "vendor" && <td className={cell}>{text(item.agenda.vendorTeam)}</td>}<td className={cn(cell, "min-w-44")}>{title(item)}</td>{track === "ready" && <td className={cell}>{text(item.agenda.personGroup)}</td>}<td className={cell}>{text(item.agenda.location)}</td><td className={cell}>{text(track === "program" ? item.agenda.personnel : item.agenda.responsible)}</td>{track === "program" && <td className={cell}>{text(item.agenda.clientInvolvement)}</td>}<td className={cell}><AgendaVisibilityBadge value={item.agenda.visibility} /></td>{track === "vendor" && <td className={cell}>{actions ? <ActionMenu label={`Change setup status for ${item.title}`} heading="Setup status" triggerContent={<SetupStatusBadge value={item.agenda.setupStatus || "tentative"} />} triggerClassName="h-auto w-auto min-h-8 rounded-full" items={(Object.keys(setupStatuses) as SetupStatus[]).map((value) => ({ label: setupStatuses[value], selected: (item.agenda.setupStatus || "tentative") === value, disabled: actions.disabled, onSelect: () => actions.onStatus(item, value) }))} /> : <SetupStatusBadge value={item.agenda.setupStatus || "tentative"} />}</td>}<td className={cell}>{track === "program" ? <div className="max-w-60"><p className="whitespace-pre-wrap">{text(item.agenda.externalDescription)}</p>{internal && item.agenda.internalNotes && <span className="mt-1 block text-[0.625rem] text-text-tertiary" title={item.agenda.internalNotes}>Private note · Open activity to read</span>}</div> : notes(item)}</td>{actions && <td className="px-1 py-2 align-top"><RowMenu item={item} actions={actions} /></td>}</tr>)}</>;
}

export function AgendaTimeline({ items, eventDate, focusDate, actions, onNavigate, onAdd }: {
  items: AgendaActivity[];
  eventDate: string;
  focusDate?: string;
  actions: AgendaActions;
  onNavigate?: () => void;
  onAdd?: (date: string) => void;
}) {
  const base = validAgendaDate(eventDate) ? eventDate : items.find(item => validAgendaDate(item.agenda.date))?.agenda.date ?? new Date().toISOString().slice(0, 10);
  const [selection, setSelection] = useState({ focusDate, day: focusDate ?? base });
  if (selection.focusDate !== focusDate) setSelection({ focusDate, day: focusDate ?? selection.day });
  const date = selection.day;
  const dayItems = items.filter(item => item.agenda.date === date);
  function move(delta: number) {
    const next = shiftAgendaDate(date, delta);
    if (!validAgendaDate(next)) return;
    setSelection({ focusDate, day: next });
    onNavigate?.();
  }
  const timed = dayItems.filter((item) => timeMinutes(item.time) >= 0), min = timed.length ? Math.floor(Math.min(...timed.map((item) => timeMinutes(item.time))) / 60) * 60 : 8 * 60, max = Math.max(min + 120, Math.ceil(Math.max(...timed.map((item) => timeMinutes(item.time) + item.agenda.duration), min + 60) / 60) * 60), range = max - min;
  const ticks = Array.from({ length: Math.floor(range / 60) + 1 }, (_, index) => min + index * 60);
  return <div className="space-y-3"><section className="overflow-hidden rounded-2xl border border-border-subtle bg-white">
    <header className="border-b border-border-subtle px-4 py-3 sm:px-5">
      <nav aria-label="Timeline days" className="inline-flex max-w-full items-center gap-2 sm:gap-3">
        <button type="button" aria-label="Previous day" title="Previous day" className={calendarArrow} onClick={() => move(-1)}><ArrowLeft aria-hidden="true" className="size-4" /></button>
        <div aria-live="polite" className="min-w-0 px-1"><h3 className="text-sm font-semibold">{agendaDateLabel(date)}</h3><p className="mt-0.5 text-[0.625rem] text-text-tertiary">{relativeAgendaDay(date, eventDate)} · {dayItems.length} {dayItems.length === 1 ? "activity" : "activities"}</p></div>
        <button type="button" aria-label="Next day" title="Next day" className={calendarArrow} onClick={() => move(1)}><ArrowRight aria-hidden="true" className="size-4" /></button>
      </nav>
    </header>
    {dayItems.length > 0 ? <div className="overflow-x-auto"><div className="min-w-[1000px]"><div className="grid grid-cols-[180px_minmax(0,1fr)] border-b border-border-subtle bg-[#fafbf9]"><p className="px-4 py-3 text-[0.625rem] font-semibold uppercase tracking-wide text-text-tertiary">Activity</p><div className="relative mr-7 h-10">{ticks.map((tick) => <span key={tick} style={{ left: `${(tick - min) / range * 100}%` }} className="absolute top-3 -translate-x-1/2 whitespace-nowrap text-[0.5625rem] text-text-tertiary">{clockLabel(tick)}</span>)}</div></div>{dayItems.map((item) => <div key={item.id} className="grid grid-cols-[180px_minmax(0,1fr)] border-b border-border-subtle last:border-0"><div className="flex min-w-0 items-start gap-1 py-3 pl-4 pr-1"><div className="min-w-0 grow pt-1"><button type="button" onClick={() => actions.onEdit(item)} className="block max-w-full truncate text-left text-xs font-medium hover:text-brand-primary" title={item.title}>{item.title}</button><p className="mt-1 truncate text-[0.625rem] text-text-tertiary">{item.agenda.vendorTeam || item.agenda.personGroup || item.agenda.location || "Activity"}</p></div>{actions.onShiftFrom && <RowMenu item={item} actions={actions} />}</div><div className="relative mr-7 min-h-20 border-l border-border-subtle">{ticks.slice(0, -1).map((tick) => <span key={tick} style={{ left: `${(tick - min) / range * 100}%` }} className="absolute inset-y-0 border-l border-dashed border-border-subtle" />)}{timeMinutes(item.time) < 0 ? <button type="button" onClick={() => actions.onEdit(item)} className="m-4 text-xs text-text-tertiary">Set activity time</button> : <button type="button" onClick={() => actions.onEdit(item)} aria-label={`${item.title}, ${agendaTimeRange(item)}`} title={`${item.title} · ${agendaTimeRange(item)}`} style={{ left: `${(timeMinutes(item.time) - min) / range * 100}%`, width: `${Math.max(item.agenda.duration / range * 100, 1.3)}%` }} className={cn("absolute top-4 flex h-11 min-w-3 flex-col justify-center overflow-hidden rounded-lg border px-2 text-left shadow-sm", item.agenda.track === "vendor" ? "border-[#e5d5bb] bg-[#f8f1e6] text-[#967b51]" : item.agenda.track === "ready" ? "border-[#d5dfec] bg-[#edf3fb] text-[#58799e]" : "border-[#cddfd1] bg-[#edf5ef] text-brand-primary")}><span className="block truncate text-[0.625rem] font-semibold">{item.title}</span><span className="block truncate text-[0.5625rem] opacity-75">{item.agenda.duration} min</span></button>}</div></div>)}</div></div> : <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-8">
      <p className="text-sm text-text-secondary">No activities to show for this day.</p>
      {onAdd && <Button type="button" size="sm" variant="outline" leadingIcon={<Plus className="size-3.5" />} disabled={actions.disabled} onClick={() => onAdd(date)}>Add</Button>}
    </div>}
    </section>
    {dayItems.length > 0 && <p className="text-[0.625rem] text-text-tertiary">Scroll horizontally to follow the day. Select an activity to view or edit its details.</p>}
  </div>;
}

export function agendaCalendarDays(month: string) { if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return []; const first = new Date(`${month}-01T12:00:00Z`); const start = new Date(first); start.setUTCDate(1 - (first.getUTCDay() + 6) % 7); return Array.from({ length: 42 }, (_, index) => { const value = new Date(start); value.setUTCDate(start.getUTCDate() + index); return value.toISOString().slice(0, 10); }); }
const calendarArrow = "flex size-9 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-background-subtle focus-visible:outline-2 focus-visible:outline-brand-primary";
const calendarModeButton = "min-h-8 rounded-md px-3 text-xs font-semibold text-text-secondary hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-brand-primary aria-pressed:bg-white aria-pressed:text-brand-primary aria-pressed:shadow-sm";
const calendarModes = { event: "Event day", three: "3 Day", week: "Week", month: "Month" } as const;
type CalendarMode = keyof typeof calendarModes;
const rangeLabel = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function AgendaCalendar({ items, eventDate, eventStartTime, focusDate, actions, onAdd, onEventDay }: {
  items: AgendaActivity[];
  eventDate: string;
  eventStartTime?: string;
  focusDate?: string;
  actions: AgendaActions;
  onAdd: (date: string) => void;
  onEventDay?: () => void;
}) {
  const base = validAgendaDate(eventDate) ? eventDate : new Date().toISOString().slice(0, 10);
  const focus = focusDate && validAgendaDate(focusDate) ? focusDate : base;
  const [navigation, setNavigation] = useState(() => ({ focus, day: focus, anchor: focus, month: focus.slice(0, 7), mode: (focus === base ? "event" : "month") as CalendarMode }));
  if (navigation.focus !== focus) {
    const mode = navigation.mode === "event" && focus !== base ? "month" : navigation.mode;
    setNavigation({ focus, day: focus, anchor: focus, month: focus.slice(0, 7), mode });
  }
  const { day, anchor, month, mode } = navigation;
  const selected = calendarDayActivities(items, day);
  const range: AgendaHourlyRange = mode === "month" ? "event" : mode;
  const dates = calendarRangeDates(anchor, range);

  function moveMonth(delta: number) {
    const first = new Date(`${month}-01T12:00:00Z`);
    first.setUTCMonth(first.getUTCMonth() + delta);
    const next = first.toISOString().slice(0, 7);
    if (agendaCalendarDays(next).length) setNavigation(current => ({ ...current, month: next }));
  }
  function jumpToEventDay() {
    setNavigation({ focus, day: base, anchor: base, month: base.slice(0, 7), mode: "event" });
    onEventDay?.();
  }
  function changeMode(value: CalendarMode) {
    if (value === "event") jumpToEventDay();
    else if (value !== mode) setNavigation(current => ({ ...current, mode: value, anchor: current.day, month: current.day.slice(0, 7) }));
  }
  function moveRange(delta: number) {
    const offset = delta * agendaHourlyRangeDays[range];
    const nextAnchor = shiftAgendaDate(anchor, offset);
    const nextDay = shiftAgendaDate(day, offset);
    if (validAgendaDate(nextAnchor) && validAgendaDate(nextDay)) {
      setNavigation(current => ({ ...current, anchor: nextAnchor, day: nextDay }));
    }
  }
  function selectDay(value: string) {
    if (mode === "month" && value === base) jumpToEventDay();
    else setNavigation(current => ({ ...current, day: value }));
  }

  return <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(235px,0.47fr)]">
    <section aria-label="Schedule calendar" className="min-w-0 overflow-hidden rounded-2xl border border-border-subtle bg-white">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle p-3 sm:p-4">
        {mode === "month" ? <nav aria-label="Calendar months" className="flex items-center gap-1">
          <button type="button" className={calendarArrow} aria-label="Previous schedule month" onClick={() => moveMonth(-1)}><ChevronLeft aria-hidden="true" className="size-4" /></button>
          <input type="month" aria-label="Schedule calendar month" value={month} onChange={e => {
            const value = e.target.value;
            if (agendaCalendarDays(value).length) setNavigation(current => ({ ...current, month: value }));
          }} className="min-h-9 w-36 rounded-lg border border-border-subtle bg-white px-2 text-xs sm:w-40" />
          <button type="button" className={calendarArrow} aria-label="Next schedule month" onClick={() => moveMonth(1)}><ChevronRight aria-hidden="true" className="size-4" /></button>
        </nav> : mode === "event" ? <h3 className="px-1 text-sm font-semibold">{agendaDateLabel(day)}</h3> : <nav aria-label="Calendar dates" className="flex items-center gap-1">
          <button type="button" className={calendarArrow} aria-label={mode === "week" ? "Previous week" : "Previous 3 days"} onClick={() => moveRange(-1)}><ChevronLeft aria-hidden="true" className="size-4" /></button>
          <h3 aria-live="polite" className="text-sm font-semibold">{rangeLabel.formatRange(new Date(`${dates[0]}T12:00:00Z`), new Date(`${dates.at(-1)}T12:00:00Z`))}</h3>
          <button type="button" className={calendarArrow} aria-label={mode === "week" ? "Next week" : "Next 3 days"} onClick={() => moveRange(1)}><ChevronRight aria-hidden="true" className="size-4" /></button>
        </nav>}
        <div role="group" aria-label="Calendar range" className="flex flex-wrap rounded-lg border border-border-subtle bg-background-subtle p-0.5">
          {(Object.keys(calendarModes) as CalendarMode[]).map(value => <button key={value} type="button" aria-pressed={mode === value} className={calendarModeButton} onClick={() => changeMode(value)}>{calendarModes[value]}</button>)}
        </div>
      </header>
      {mode === "month" ? <AgendaMonthGrid items={items} day={day} month={month} eventDate={eventDate} onDay={selectDay} /> : <AgendaDayGrid items={items} dates={dates} day={day} eventDate={eventDate} eventStartTime={eventStartTime} range={range} onDay={selectDay} onActivity={actions.onEdit} />}
    </section>
    <section aria-label="Selected day activities" className="flex min-w-0 flex-col rounded-2xl border border-border-subtle bg-white p-4 sm:p-5">
      <div className="flex shrink-0 items-start justify-between gap-3">
        <div aria-live="polite"><p className="text-[0.625rem] font-semibold uppercase tracking-wide text-text-tertiary">Selected day</p><h3 className="mt-1 text-sm font-semibold">{agendaDateLabel(day)}</h3><p className="mt-1 text-[0.625rem] text-text-tertiary">{relativeAgendaDay(day, eventDate)}</p></div>
        <Button type="button" size="sm" variant="outline" disabled={actions.disabled} leadingIcon={<Plus className="size-3.5" />} onClick={() => onAdd(day)}>Add</Button>
      </div>
      <div key={day} role="region" aria-label="Activity list" tabIndex={0} className="mt-4 min-h-0 space-y-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary lg:flex-1 lg:overflow-y-auto lg:overscroll-y-contain lg:[contain:size]">
        {selected.length ? selected.map(item => <div key={item.id} className="flex items-start rounded-xl border border-border-subtle hover:border-brand-primary/35">
          <button type="button" onClick={() => actions.onEdit(item)} className="min-w-0 grow rounded-xl p-3 text-left">
            <span className="flex items-center gap-1.5 text-[0.625rem] text-text-tertiary"><Clock3 className="size-3 shrink-0" />{agendaTimeRange(item)}</span>
            {item.agenda.date !== day && <span className="mt-1 block text-[0.625rem] text-text-secondary">Continues from previous day</span>}
            <span className="mt-2 block break-words text-xs font-semibold">{item.title}</span>
            <span className="mt-1 block break-words text-[0.625rem] text-text-secondary">{[item.agenda.location, item.agenda.vendorTeam || item.agenda.personGroup].filter(Boolean).join(" · ")}</span>
            <span className="mt-2 block"><AgendaVisibilityBadge value={item.agenda.visibility} /></span>
          </button>
          {actions.onShiftFrom && <RowMenu item={item} actions={actions} />}
        </div>) : <p className="rounded-xl bg-background-subtle px-4 py-8 text-center text-xs leading-6 text-text-secondary">Nothing scheduled for this day. Add an activity or select another date.</p>}
      </div>
    </section>
  </div>;
}

function AgendaMonthGrid({ items, month, day, eventDate, onDay }: { items: AgendaActivity[]; month: string; day: string; eventDate: string; onDay: (value: string) => void }) {
  return <div aria-label="Month grid">
    <div className="grid grid-cols-7 border-b border-border-subtle">
      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(label => <span key={label} className="py-3 text-center text-[0.625rem] font-medium text-text-tertiary">{label}</span>)}
    </div>
    <div className="grid grid-cols-7">
      {agendaCalendarDays(month).map(date => {
        const activities = calendarDayActivities(items, date);
        return <button type="button" key={date} aria-label={`${agendaDateLabel(date)}${date === eventDate ? ", Event day" : ""}, ${activities.length} ${activities.length === 1 ? "activity" : "activities"}`} aria-pressed={day === date} onClick={() => onDay(date)}
          className={cn("flex min-h-20 min-w-0 flex-col border-b border-r border-border-subtle p-1.5 text-left transition-colors sm:min-h-24 sm:p-2", date.slice(0, 7) !== month ? "bg-[#fafbf9] text-text-tertiary" : "bg-white text-text-primary", day === date && "relative z-10 bg-[#f4f8f4] outline-2 -outline-offset-2 outline-brand-primary")}>
          <span className="flex w-full flex-wrap items-center gap-1">
            <span className={cn("flex size-6 items-center justify-center rounded-full text-xs", date === eventDate && "bg-brand-primary font-semibold text-white")}>{Number(date.slice(-2))}</span>
            {date === eventDate && <span className="hidden text-[0.5625rem] font-semibold text-brand-primary sm:inline">Event day</span>}
          </span>
          {activities.slice(0, 2).map(item => <span key={item.id} className="mt-1 hidden w-full truncate rounded bg-[#edf2ee] px-1 py-0.5 text-[0.5rem] text-brand-primary sm:block">{item.agenda.date === date ? item.time : "Continues ·"} {item.title}</span>)}
          {activities.length > 0 && <span className="mt-auto text-[0.5625rem] font-medium text-brand-primary">{activities.length} <span className="hidden sm:inline">{activities.length === 1 ? "activity" : "activities"}</span></span>}
        </button>;
      })}
    </div>
  </div>;
}
