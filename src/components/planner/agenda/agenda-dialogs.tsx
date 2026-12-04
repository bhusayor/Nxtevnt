"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AlertCircle, CalendarDays, Clock3, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { agendaDateLabel, agendaDateTimeAt, agendaTimeRange, agendaTracks, agendaWindow, agendaVisibilities, clockLabel, setupStatusOptions, setupStatuses, shiftAgendaDate, timeMinutes, trackVisibilities, type AgendaActivity, type AgendaFields, type AgendaTimeEdit, type AgendaTrack } from "@/lib/event-agenda";
import type { PlannerEvent } from "@/lib/planner-events";
import { previewAgendaTemplate, type AgendaTemplate, type AgendaTemplateOptions, type AgendaTemplateTiming } from "@/lib/agenda-templates";
import { AgendaTimeFields } from "./agenda-time-fields";
import { cn } from "@/lib/utils/cn";

export function AgendaDialogFrame({ title, description, children, footer, onClose, onSubmit, wide = false }: { title: string; description: string; children: ReactNode; footer: ReactNode; onClose: () => void; onSubmit?: (event: FormEvent<HTMLFormElement>) => void; wide?: boolean }) {
  return <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-[#10231a]/50 backdrop-blur-[2px]" /><Dialog.Content className={cn("fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-[var(--shadow-lg)] focus:outline-none", wide ? "max-w-4xl" : "max-w-xl")}><header className="flex shrink-0 items-start justify-between gap-4 border-b border-border-subtle p-5 sm:px-6"><div><Dialog.Title className="text-lg font-semibold tracking-tight">{title}</Dialog.Title><Dialog.Description className="mt-1.5 text-xs leading-5 text-text-secondary">{description}</Dialog.Description></div><Dialog.Close asChild><button type="button" aria-label={`Close ${title}`} className="flex size-8 shrink-0 items-center justify-center rounded-full text-text-tertiary hover:bg-background-subtle"><X className="size-4" /></button></Dialog.Close></header><form onSubmit={onSubmit || ((event) => event.preventDefault())} className="flex min-h-0 flex-1 flex-col"><div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">{children}</div><footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border-subtle bg-white p-4 sm:px-6">{footer}</footer></form></Dialog.Content></Dialog.Portal></Dialog.Root>;
}

export function AgendaActivityDialog({ event, track, item, initialDate, error, clientMode = false, onClose, onSave }: { event: PlannerEvent; track: AgendaTrack; item?: AgendaActivity; initialDate?: string; error?: string; clientMode?: boolean; onClose: () => void; onSave: (item: AgendaActivity, editing: boolean, expectedRevision?: string) => boolean }) {
  const [title, setTitle] = useState(item?.title || "");
  const [time, setTime] = useState(item?.time || event.startTime || "09:00");
  const [duration, setDuration] = useState(String(item?.agenda.duration || 60));
  const [dateMode, setDateMode] = useState<string>(item ? [-1, 0, 1].includes(item.agenda.dayOffset ?? NaN) ? String(item.agenda.dayOffset) : "custom" : initialDate && initialDate !== event.date ? "custom" : "0");
  const [customDate, setCustomDate] = useState(item?.agenda.date || initialDate || event.date);
  const [fields, setFields] = useState<AgendaFields>(item?.agenda || { track, date: event.date, duration: 60, visibility: clientMode ? "client" : "planner", setupStatus: track === "vendor" ? "tentative" : undefined });
  const saving = useRef(false);
  const set = (key: keyof AgendaFields, value: string) => setFields((current) => ({ ...current, [key]: value }));
  const end = timeMinutes(time) >= 0 && Number.isInteger(Number(duration)) && Number(duration) >= 1 && Number(duration) <= 1440 ? clockLabel(timeMinutes(time) + Number(duration)) : "—";
  function submit(e: FormEvent) { e.preventDefault(); if (saving.current) return; saving.current = true; try { const next: AgendaActivity = { ...item, id: item?.id || crypto.randomUUID(), title, time, agenda: { ...fields, track, duration: Number(duration), date: dateMode === "custom" ? customDate : shiftAgendaDate(event.date, Number(dateMode)), dayOffset: dateMode === "custom" ? undefined : Number(dateMode) } }; if (onSave(next, Boolean(item), item?.agenda.updatedAt)) onClose(); } finally { saving.current = false; } }
  return <AgendaDialogFrame title={item ? track === "vendor" ? "Edit setup task" : "Edit activity" : track === "vendor" ? "Add setup task" : "Add activity"} description={`${agendaTracks[track].title} · ${event.name}`} onClose={onClose} onSubmit={submit} footer={<><Button variant="ghost" type="button" onClick={onClose}>Cancel</Button><Button type="submit" disabled={Boolean(event.cancelledAt)}>{item ? "Save changes" : track === "vendor" ? "Add setup task" : "Add activity"}</Button></>}><fieldset disabled={Boolean(event.cancelledAt)} className="min-w-0 space-y-5">
    <Input label={track === "vendor" ? "Setup task title" : "Activity title"} required autoFocus maxLength={160} placeholder={track === "program" ? "e.g. Couple entrance" : track === "vendor" ? "e.g. Stage rigging" : "e.g. Family photographs"} value={title} onChange={(e) => setTitle(e.target.value)} />
    <fieldset><legend className="mb-2 text-xs font-semibold">Date <span className="text-error">*</span></legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[{ value: "0", title: "Event day" }, { value: "-1", title: "Day before" }, { value: "1", title: "Day after" }, { value: "custom", title: "Custom date" }].map((option) => <button type="button" key={option.value} aria-pressed={dateMode === option.value} onClick={() => setDateMode(option.value)} className={cn("rounded-xl border px-2.5 py-2.5 text-left text-xs transition-colors", dateMode === option.value ? "border-brand-primary bg-[#edf4ef] text-brand-primary" : "border-border-subtle text-text-secondary")}><span className="flex items-center gap-1.5 font-semibold">{option.value === "custom" && <CalendarDays className="size-3" />}{option.title}</span><span className="mt-1 block text-[0.625rem] leading-4 opacity-75">{option.value === "custom" ? "Pick a date" : agendaDateLabel(shiftAgendaDate(event.date, Number(option.value)))}</span></button>)}</div>{dateMode === "custom" && <div className="mt-3 max-w-64"><Input type="date" label="Custom activity date" required value={customDate} onChange={(e) => setCustomDate(e.target.value)} /></div>}</fieldset>
    <div className="grid gap-4 sm:grid-cols-2"><Input type="time" label="Start time" required value={time} onChange={(e) => setTime(e.target.value)} /><Input type="number" label="Duration (minutes)" required min={1} max={1440} step={1} value={duration} onChange={(e) => setDuration(e.target.value)} helperText={`Ends at ${end}`} /></div>
    {!clientMode && <Select label="Visibility" required value={fields.visibility} onValueChange={(value) => set("visibility", value)} options={trackVisibilities(track).map((value) => ({ value, label: agendaVisibilities[value] }))} helperText="Internal notes are always kept in your planner workspace." />}
    {clientMode && <p className="rounded-xl bg-background-subtle p-3 text-xs leading-5 text-text-secondary">Changes are visible to you and your planner. Activity visibility is managed by your planner.</p>}
    {track === "vendor" && <div className="grid gap-4 sm:grid-cols-2"><Input label="Vendor / team" required={fields.visibility === "vendors"} maxLength={200} value={fields.vendorTeam || ""} onChange={(e) => set("vendorTeam", e.target.value)} placeholder="e.g. Décor team" /><Select label="Setup status" value={fields.setupStatus || "tentative"} onValueChange={(value) => set("setupStatus", value)} options={[...setupStatusOptions, ...(fields.setupStatus === "in-progress" ? [{ value: "in-progress", label: setupStatuses["in-progress"] }] : [])]} /></div>}
    {track === "ready" && <Input label="Person / group" maxLength={200} value={fields.personGroup || ""} onChange={(e) => set("personGroup", e.target.value)} placeholder="e.g. Bridal party" />}
    <div className="grid gap-4 sm:grid-cols-2"><Input label={track === "vendor" ? "Location / area" : "Location"} maxLength={200} value={fields.location || ""} onChange={(e) => set("location", e.target.value)} /><Input label={track === "program" ? "Personnel" : "Responsible person"} maxLength={200} value={(track === "program" ? fields.personnel : fields.responsible) || ""} onChange={(e) => set(track === "program" ? "personnel" : "responsible", e.target.value)} /></div>
    {track === "program" && <Input label="Client involvement / responsible parties" maxLength={200} value={fields.clientInvolvement || ""} onChange={(e) => set("clientInvolvement", e.target.value)} placeholder="e.g. Couple, parents, family" />}
    {!clientMode && <Textarea label="Internal notes" optional rows={3} maxLength={2000} value={fields.internalNotes || ""} onChange={(e) => set("internalNotes", e.target.value)} helperText="Planner only. Never included in a client or vendor copy." />}
    <Textarea label="External description" optional rows={3} maxLength={2000} value={fields.externalDescription || ""} onChange={(e) => set("externalDescription", e.target.value)} helperText="Included when this activity is visible in a shared preview or export." />
    {error && <p role="alert" className="rounded-xl bg-error-soft px-3 py-2 text-xs text-error">{error}</p>}
  </fieldset></AgendaDialogFrame>;
}

export function AgendaTemplateDialog({ event, templates, track, error, onClose, onLoad }: {
  event: PlannerEvent; templates: AgendaTemplate[]; track: AgendaTrack; error?: string; onClose: () => void;
  onLoad: (template: AgendaTemplate, options: AgendaTemplateOptions) => boolean;
}) {
  const available = templates.filter((item) => item.track === track);
  const [selected, setSelected] = useState(available[0]?.id || "");
  const [timing, setTiming] = useState<AgendaTemplateTiming>("match");
  const [timeEdit, setTimeEdit] = useState<AgendaTimeEdit>();
  const [replace, setReplace] = useState(false);
  const template = available.find((item) => item.id === selected);
  const templatePreview = template && previewAgendaTemplate(event, template, { timing: "template" });
  const eventStart = timeMinutes(event.startTime || "");
  const customTime = eventStart >= 0 ? event.startTime : templatePreview?.activities[0]?.time;
  const options = { timing, customTime, timeEdit, replace };
  const preview = template && previewAgendaTemplate(event, template, options);
  const rows = preview?.activities ?? [];
  const range = agendaWindow(rows);
  const end = range && agendaDateTimeAt(range.end);
  const fieldRange = range ?? agendaWindow(templatePreview?.activities ?? []);
  const count = (size: number) => `${size} ${size === 1 ? "activity" : "activities"}`;
  const existingCount = preview?.existingCount ?? 0;
  const overlaps = preview?.overlaps ?? [];
  const overlap = overlaps[0];
  const timingChoices = [
    { value: "match", label: "Match this event", hint: eventStart >= 0 ? `Uses your event start time of ${clockLabel(eventStart)}.` : "Add an event start time to anchor the schedule. For now, the template times apply." },
    { value: "template", label: "Use template times", hint: templatePreview?.activities.length ? `Keeps the original ${clockLabel(timeMinutes(templatePreview.activities[0].time))} start.` : "Keeps the original schedule." },
    { value: "custom", label: "New start time", hint: "Choose a new start or end time." },
  ] as const;

  return <AgendaDialogFrame wide title="Load a schedule template" description={`Preview how a template will fit into ${agendaTracks[track].title.toLocaleLowerCase()}.`} onClose={onClose}
    onSubmit={(submit) => { submit.preventDefault(); if (template && rows.length && onLoad(template, options)) onClose(); }}
    footer={<>
      <div className="mr-auto min-w-0 grow basis-full text-xs leading-5 sm:basis-0">
        <p className="font-medium text-text-primary">{count(rows.length)} to add{replace && existingCount ? ` · ${count(existingCount)} to replace` : ""}</p>
        {overlap && <p className="text-[#866027]">{count(overlaps.length)} overlap{overlaps.length === 1 ? "s" : ""} with this timeline.</p>}
      </div>
      <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
      <Button type="submit" disabled={!rows.length}>{replace && existingCount ? "Replace timeline" : "Load template"}</Button>
    </>}>
    <div className="space-y-5">
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-semibold">Timing</legend>
        <div className="grid gap-2 sm:grid-cols-3">{timingChoices.map((choice) => <TemplateChoice key={choice.value} group="template-timing" label={choice.label} hint={choice.hint} selected={timing === choice.value} onSelect={() => setTiming(choice.value)} />)}</div>
        {timing === "custom" ? <div className="mt-3 max-w-md">
          <AgendaTimeFields window={fieldRange} edit={timeEdit} labels={["Template start time", "Template end time"]} onEdit={setTimeEdit} />
        </div> : end && <p className="mt-3 py-1 text-xs text-text-secondary" aria-live="polite">Starts <strong className="text-text-primary">{clockLabel(timeMinutes(rows[0].time))}</strong> · Ends <strong className="text-text-primary">{clockLabel(timeMinutes(end.time))}</strong>{end.date !== rows[0].agenda.date ? ` on ${agendaDateLabel(end.date)}` : ""}</p>}
      </fieldset>
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-semibold">What’s already there</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <TemplateChoice group="template-existing" label="Add alongside" hint={existingCount ? `Keeps ${count(existingCount)} on this timeline.` : "Add activities to this timeline."} selected={!replace} onSelect={() => setReplace(false)} />
          <TemplateChoice group="template-existing" label="Replace everything" hint={existingCount ? `Removes ${count(existingCount)} from this timeline first.` : "This timeline is empty."} selected={replace} onSelect={() => setReplace(true)} disabled={!existingCount} />
        </div>
        {overlap && <p role="status" className="mt-3 flex items-start gap-2 rounded-lg bg-[#fbf4e5] px-3 py-2.5 text-xs leading-5 text-[#795923]"><AlertCircle className="mt-0.5 size-4 shrink-0" /><span>{count(overlaps.length)} overlap{overlaps.length === 1 ? "s" : ""} with what’s already on the timeline, starting with {overlap.title} at {clockLabel(timeMinutes(overlap.time))} on {agendaDateLabel(overlap.agenda.date)}. You can load them as shown or change the start time.</span></p>}
      </fieldset>
      <section className="border-t border-border-subtle pt-4">
        <h3 className="mb-3 text-sm font-semibold">Choose a template</h3>
        <div className="grid items-start gap-3 md:grid-cols-[220px_minmax(0,1fr)]">
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-1" aria-label="Available schedule templates">{available.map((item) => <TemplateChoice key={item.id} group="template-choice" label={item.name} hint={`${item.custom ? "Your template" : "Starter template"} · ${count(item.rows.length)}`} selected={item.id === selected} onSelect={() => { setSelected(item.id); setTimeEdit((current) => current && { ...current, date: undefined }); }} />)}</div>
          {template && <div className="min-w-0 overflow-hidden rounded-xl border border-border-subtle">
            <div className="border-b border-border-subtle bg-background-subtle px-4 py-3"><h4 className="text-sm font-semibold">{template.name}</h4><p className="mt-1 text-xs leading-5 text-text-secondary">{template.description}</p></div>
            {rows.length ? <ol className="divide-y divide-border-subtle px-4">{rows.map((item) => <li key={item.id} className="flex flex-wrap items-start gap-x-3 gap-y-1 py-2.5">
              <Clock3 className="mt-0.5 size-3.5 shrink-0 text-text-tertiary" />
              <div className="min-w-0 flex-1"><p className="text-xs font-medium">{item.title}</p><p className="mt-1 text-[0.6875rem] text-text-tertiary">{agendaDateLabel(item.agenda.date)} · {item.agenda.duration} min</p></div>
              <p className="text-xs font-medium tabular-nums text-text-secondary">{agendaTimeRange(item)}</p>
            </li>)}</ol> : <p className="p-4 text-xs text-text-secondary">{timing === "custom" && timeEdit && !timeEdit.time ? "Enter a start or end time to preview the activities." : "This template has no valid activity times."}</p>}
          </div>}
        </div>
      </section>
      {error && <p role="alert" className="text-xs text-error">{error}</p>}
    </div>
  </AgendaDialogFrame>;
}

function TemplateChoice({ group, label, hint, selected, onSelect, disabled }: {
  group: string; label: string; hint: string; selected: boolean; onSelect: () => void; disabled?: boolean;
}) {
  return <label className={cn("flex min-w-0 items-start gap-2.5 rounded-xl border px-3 py-2.5", selected ? "border-brand-primary/45 bg-[#f0f5f0]" : "border-border-subtle bg-white", disabled ? "opacity-55" : "cursor-pointer hover:border-brand-primary/45")}>
    <input type="radio" name={group} checked={selected} onChange={onSelect} disabled={disabled} className="mt-0.5 size-4 shrink-0 accent-brand-primary" />
    <span><span className="block text-xs font-semibold">{label}</span><span className="mt-1 block text-[0.6875rem] leading-4 text-text-secondary">{hint}</span></span>
  </label>;
}

export function SaveAgendaTemplateDialog({ error, onClose, onSave }: { error?: string; onClose: () => void; onSave: (name: string) => boolean }) { const [name, setName] = useState(""); return <AgendaDialogFrame title="Save as a template" description="Keep the structure and timings for your next event." onClose={onClose} onSubmit={(e) => { e.preventDefault(); if (onSave(name)) onClose(); }} footer={<><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" disabled={name.trim().length < 3}>Save template</Button></>}><Input label="Template name" required maxLength={80} autoFocus placeholder="e.g. Our signature reception flow" value={name} onChange={(e) => setName(e.target.value)} /><p className="mt-4 text-xs leading-6 text-text-secondary">Activity titles, timings and visibility are saved. Assignment fields, locations, notes and descriptions aren’t copied.</p>{error && <p role="alert" className="mt-3 text-xs text-error">{error}</p>}</AgendaDialogFrame>; }

export { AgendaShareDialog } from "./agenda-sharing-dialogs";
