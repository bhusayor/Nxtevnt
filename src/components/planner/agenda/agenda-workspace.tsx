"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CalendarDays, CalendarClock, ClipboardList, Clock3, Download, Eye, EyeOff, FileText, List, Plus, Save, Send } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { DeleteConfirmation } from "@/components/ui/delete-confirmation";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { updatePlannerEvent, type EventItem, type PlannerEvent } from "@/lib/planner-events";
import { agendaConflicts, agendaDateLabel, agendaTracks, agendaVisibilities, eventAgenda, filterAgenda, removeAgendaActivity, saveAgendaActivity, setAgendaSharing, setupStatuses, timeMinutes, trackVisibilities, updateSetupStatus, type AgendaActivity, type AgendaTrack } from "@/lib/event-agenda";
import { applyAgendaTemplate, saveAgendaTemplate, useAgendaTemplates } from "@/lib/agenda-templates";
import { agendaShiftAmount, commitAgendaShift, undoAgendaShift, type AgendaTimeChange } from "@/lib/agenda-shift";
import { usePlannerTeam } from "@/lib/planner-team";
import { AgendaShiftPanel, AgendaShiftNotice, AgendaChangeHistory, type AgendaShiftSelection } from "./agenda-shift-panel";
import { openAgendaPdf } from "@/lib/agenda-export";
import { AgendaActivityDialog, AgendaShareDialog, AgendaTemplateDialog, SaveAgendaTemplateDialog } from "./agenda-dialogs";
import { AgendaCalendar, AgendaTable, AgendaTimeline, type AgendaActions } from "./agenda-views";
import { AgendaExportDialog } from "./agenda-export-dialog";
import { cn } from "@/lib/utils/cn";

type View = "table" | "timeline" | "calendar";
export function AgendaWorkspace({ event, viewer = "owner", partnerName, initialShift }: { event: PlannerEvent; viewer?: string; partnerName?: string; initialShift?: AgendaShiftSelection }) {
  const team = usePlannerTeam();
  const [track, setTrack] = useState<AgendaTrack>("program"), [view, setView] = useState<View>("table");
  const [search, setSearch] = useState(""), [date, setDate] = useState("all"), [visibility, setVisibility] = useState("all"), [status, setStatus] = useState("all");
  const [editor, setEditor] = useState<{ item?: AgendaActivity; date?: string } | null>(null);
  const [modal, setModal] = useState<"load" | "save" | "share" | "export" | null>(null);
  const [deleting, setDeleting] = useState<AgendaActivity | null>(null), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [shifting, setShifting] = useState<AgendaShiftSelection | undefined>(initialShift);
  const [undo, setUndo] = useState<{ change: AgendaTimeChange; originals: EventItem[]; date: string; message: string }>();
  useEffect(() => {
    if (!undo) return;
    const timeout = window.setTimeout(() => setUndo(undefined), 10000);
    return () => window.clearTimeout(timeout);
  }, [undo]);
  const templates = useAgendaTemplates(), all = eventAgenda(event), trackRows = all.filter((item) => item.agenda.track === track);
  const rows = filterAgenda(all, track, { search, date, visibility, status }), conflicts = agendaConflicts(all), copy = agendaTracks[track], locked = Boolean(event.cancelledAt);
  const dates = [...new Set([event.date, ...trackRows.map((item) => item.agenda.date)])].sort();
  const filtered = Boolean(search.trim() || date !== "all" || visibility !== "all" || status !== "all");
  function reset() { setSearch(""); setDate("all"); setVisibility("all"); setStatus("all"); }
  function persist(change: (current: PlannerEvent) => PlannerEvent, message: string) {
    try { let found = false; updatePlannerEvent(event.id, (current) => { found = true; return change(current); }); if (!found) throw new Error("This event no longer exists."); setError(""); setNotice(message); return true; }
    catch (problem) { setError(problem instanceof Error ? problem.message : "The schedule couldn’t be saved. Please try again."); return false; }
  }
  function startShift(anchor?: AgendaActivity) {
    setView("table");
    setShifting({ anchor: anchor?.id, date: date === "all" ? event.date : date });
    setError("");
    setNotice("");
  }
  function shift(ids: Set<string>, minutes: number, reason: string) {
    const at = new Date().toISOString();
    const tracks: AgendaTimeChange["tracks"] = {};
    for (const item of all) if (ids.has(item.id)) tracks[item.agenda.track] = (tracks[item.agenda.track] ?? 0) + 1;
    const change: AgendaTimeChange = {
      id: crypto.randomUUID(), at, by: partnerName || team.find((member) => member.id === viewer)?.name || "Planner",
      tracks, minutes, reason: reason.trim() || undefined,
    };
    const message = `${ids.size} ${ids.size === 1 ? "activity" : "activities"} moved ${agendaShiftAmount(minutes)}.`;
    if (persist((current) => commitAgendaShift(current, event, ids, change), "")) {
      setUndo({ change, originals: event.sections.agenda.filter((item) => ids.has(item.id)), date: event.date, message });
      reset();
      setShifting(undefined);
    }
  }
  function undoShift() {
    if (!undo) return;
    persist((current) => undoAgendaShift(current, undo.change.id, undo.originals, undo.date, new Date().toISOString()), "Original times restored.");
    setUndo(undefined);
  }
  function openEditor(item?: AgendaActivity, selectedDate?: string) { setError(""); setEditor({ item, date: selectedDate }); }
  const actions: AgendaActions = {
    disabled: locked, onShiftFrom: startShift, onEdit: (item) => openEditor(item), onDelete: (item) => { setError(""); setDeleting(item); },
    onDuplicate: (item) => persist((current) => saveAgendaActivity(current, { ...item, id: crypto.randomUUID(), title: `${item.title.slice(0, 153)} (copy)`, agenda: { ...item.agenda, updatedAt: undefined } }, new Date().toISOString()), "Activity duplicated. Open it to adjust the timing."),
    onStatus: (item, value) => persist((current) => updateSetupStatus(current, item.id, value, new Date().toISOString()), `Setup status changed to ${setupStatuses[value].toLocaleLowerCase()}.`),
  };
  const button = (value: typeof modal) => { setError(""); setModal(value); };
  return <div className="space-y-5">
    <div role="tablist" aria-label="Agenda schedules" className="flex max-w-full gap-1 overflow-x-auto border-b border-border-subtle pb-3">{(Object.keys(agendaTracks) as AgendaTrack[]).map((value) => <button key={value} type="button" role="tab" aria-selected={track === value} aria-controls={`agenda-${event.id}-${value}`} onClick={() => { setTrack(value); setShifting(undefined); reset(); setError(""); }} className={cn("shrink-0 rounded-full px-4 py-2.5 text-xs font-medium transition-colors", track === value ? "bg-brand-primary text-white shadow-sm" : "text-text-secondary hover:bg-white")}>{agendaTracks[value].title}</button>)}</div>
    <section role="tabpanel" id={`agenda-${event.id}-${track}`} aria-label={copy.title} className="space-y-5">
      <header className="flex flex-col justify-between gap-4 2xl:flex-row 2xl:items-start"><div><div className="flex flex-wrap items-center gap-2.5"><h2 className="text-xl font-semibold tracking-tight">{copy.title}</h2>{track === "program" ? <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d8e6da] bg-white px-2.5 py-1 text-[0.625rem] text-brand-primary"><span className="size-1.5 rounded-full bg-[#71a580]" />Client preview available</span> : track === "ready" ? <span className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-white px-2 py-1 text-[0.625rem] text-text-secondary">{event.agendaSharing?.readyPublishedAt ? <Eye className="size-3" /> : <EyeOff className="size-3" />}{event.agendaSharing?.readyPublishedAt ? "Published in client preview" : "Draft · Not shared"}</span> : event.agendaSharing?.vendorSharedAt && <span className="rounded-full border border-border-subtle bg-white px-2 py-1 text-[0.625rem] text-text-secondary">{event.agendaSharing.vendorRecipients?.length || 0} teams in vendor preview</span>}<AgendaChangeHistory history={event.agendaTimeChanges ?? []} track={track} timeZone={event.timeZone} /></div><p className="mt-2 text-xs leading-5 text-text-secondary">{copy.subtitle}</p></div>{!shifting && <div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" disabled={locked} leadingIcon={<ClipboardList className="size-3.5" />} onClick={() => button("load")}>Load template</Button><Button type="button" size="sm" variant="outline" disabled={locked || !trackRows.length} leadingIcon={<Save className="size-3.5" />} onClick={() => button("save")}>Save as template</Button><Button type="button" size="sm" variant="outline" disabled={!rows.length} leadingIcon={<Download className="size-3.5" />} onClick={() => button("export")}>Export PDF</Button>{track !== "program" && <Button type="button" size="sm" variant="outline" disabled={locked} leadingIcon={<Send className="size-3.5" />} onClick={() => button("share")}>{track === "vendor" ? "Share setup timeline" : event.agendaSharing?.readyPublishedAt ? "Manage publishing" : "Publish to client"}</Button>}<Button type="button" size="sm" variant="outline" disabled={locked || !trackRows.some((item) => timeMinutes(item.time) >= 0)} leadingIcon={<Clock3 className="size-3.5" />} onClick={() => startShift()}>Shift times</Button><Button type="button" size="sm" disabled={locked} leadingIcon={<Plus className="size-3.5" />} onClick={() => openEditor()}>{copy.action}</Button></div>}</header>
      {locked && <p className="rounded-xl border border-border-subtle bg-white px-4 py-3 text-xs text-text-secondary">This event was cancelled. The schedule is read-only; you can still export a copy.</p>}
      {undo && <AgendaShiftNotice message={undo.message} onUndo={undoShift} />}
      {notice && <p role="status" className="rounded-xl border border-[#dce7de] bg-white px-4 py-3 text-xs text-brand-primary">{notice}</p>}{error && !editor && !modal && !deleting && !shifting && <p role="alert" className="rounded-xl bg-error-soft px-4 py-3 text-xs text-error">{error}</p>}
      {shifting && !locked ? <AgendaShiftPanel event={event} track={track} selection={shifting} error={error} onCancel={() => { setShifting(undefined); setError(""); }} onCommit={shift} /> : <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div role="group" aria-label="Schedule view" className="flex w-fit gap-1 rounded-xl border border-border-subtle bg-[#f1f3f0] p-1">{([{ value: "table", title: "Table view", Icon: List }, { value: "timeline", title: "Timeline view", Icon: Clock3 }, { value: "calendar", title: "Calendar view", Icon: CalendarDays }] as const).map(({ value, title, Icon }) => <button type="button" key={value} aria-pressed={view === value} onClick={() => setView(value)} className={cn("flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.6875rem] font-medium sm:px-3", view === value ? "bg-white text-text-primary shadow-sm" : "text-text-tertiary hover:text-text-primary")}><Icon className="size-3.5" />{title}</button>)}</div><p className="text-[0.625rem] text-text-tertiary">{rows.length} of {trackRows.length} activities · Times in {event.timeZone || "Africa/Lagos"}</p></div>
      <div className={cn("grid gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1fr)_180px_180px]", track === "vendor" && "xl:grid-cols-[minmax(220px,1fr)_180px_180px_160px]")}><SearchInput aria-label="Search schedule activities" placeholder="Search activity, location, vendor or person…" value={search} onChange={(e) => setSearch(e.target.value)} onClear={() => setSearch("")} className="text-xs" /><Select ariaLabel="Filter schedule by date" value={date} onValueChange={setDate} options={[{ value: "all", label: "All dates" }, ...dates.map((value) => ({ value, label: agendaDateLabel(value) }))]} className="text-xs" /><Select ariaLabel="Filter schedule visibility" value={visibility} onValueChange={setVisibility} options={[{ value: "all", label: "All visibility" }, ...trackVisibilities(track).map((value) => ({ value, label: agendaVisibilities[value] }))]} className="text-xs" />{track === "vendor" && <Select ariaLabel="Filter setup status" value={status} onValueChange={setStatus} options={[{ value: "all", label: "All statuses" }, ...Object.entries(setupStatuses).map(([value, label]) => ({ value, label }))]} className="text-xs" />}</div>
      <div className="flex flex-wrap items-center justify-between gap-2">{rows.some((item) => conflicts.has(item.id)) ? <p className="flex items-center gap-1.5 text-[0.6875rem] text-[#a17b36]"><AlertCircle className="size-3.5" />Some timings overlap. Check the programme or assigned person/team.</p> : <p className="text-[0.625rem] text-text-tertiary">{track === "vendor" ? "Select a status to update it. Use the row menu for more actions." : "Select an activity to view or edit the details."}</p>}{filtered && <button type="button" onClick={reset} className="text-xs font-semibold text-brand-primary hover:underline">Clear filters</button>}</div>
      {view === "calendar" ? <AgendaCalendar key={`${track}-calendar`} items={rows} eventDate={event.date} focusDate={date === "all" ? undefined : date} actions={actions} onAdd={(value) => openEditor(undefined, value)} /> : rows.length ? view === "table" ? <AgendaTable key={`${track}-table`} items={rows} track={track} eventDate={event.date} conflicts={conflicts} actions={actions} /> : <AgendaTimeline key={`${track}-timeline`} items={rows} eventDate={event.date} actions={actions} /> : <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-white p-6 text-center"><span className="flex size-12 items-center justify-center rounded-2xl bg-[#f0f4ee] text-brand-primary"><CalendarClock className="size-6" /></span><h3 className="mt-4 text-base font-semibold">{filtered ? "No activities match these filters" : copy.empty}</h3><p className="mt-2 max-w-md text-xs leading-6 text-text-secondary">{filtered ? "Try another date or search, or clear your filters." : copy.description}</p><div className="mt-5 flex gap-2">{filtered ? <Button variant="outline" type="button" size="sm" onClick={reset}>Clear filters</Button> : <><Button type="button" size="sm" variant="outline" disabled={locked} onClick={() => button("load")}>Load a template</Button><Button type="button" size="sm" disabled={locked} onClick={() => openEditor()}>{copy.action}</Button></>}</div></div>}
      </>}
      <p className="flex items-start gap-1.5 text-[0.625rem] leading-5 text-text-tertiary"><FileText className="mt-0.5 size-3 shrink-0" />Schedules and templates are saved in this browser. Visibility controls local previews and exported copies; live account delivery isn’t connected.</p>
    </section>
    {editor && <AgendaActivityDialog key={editor.item?.id || `new-${track}-${editor.date || "event"}`} event={event} track={track} item={editor.item} initialDate={editor.date} error={error} onClose={() => { setEditor(null); setError(""); }} onSave={(item, editing, expectedRevision) => persist((current) => saveAgendaActivity(current, item, new Date().toISOString(), editing, expectedRevision), editing ? "Activity updated." : "Activity added to the schedule.")} />}
    {modal === "load" && <AgendaTemplateDialog key={track} event={event} templates={templates} track={track} error={error} onClose={() => { setModal(null); setError(""); }} onLoad={(template, options) => persist((current) => {
      if (current.date !== event.date || current.startTime !== event.startTime || JSON.stringify(current.sections.agenda) !== JSON.stringify(event.sections.agenda)) {
        throw new Error("The schedule changed. Review the updated preview before loading.");
      }
      return applyAgendaTemplate(current, template, new Date().toISOString(), undefined, options);
    }, `${template.rows.length} ${template.rows.length === 1 ? "activity" : "activities"} added. ${options?.replace ? "The previous timeline was replaced." : "Existing activities were kept."}`)} />}
    {modal === "save" && <SaveAgendaTemplateDialog error={error} onClose={() => { setModal(null); setError(""); }} onSave={(name) => { try { saveAgendaTemplate(event, track, name); setNotice("Template saved for your next event."); setError(""); return true; } catch (problem) { setError(problem instanceof Error ? problem.message : "Template couldn’t be saved."); return false; } }} />}
    {modal === "share" && track !== "program" && <AgendaShareDialog event={event} track={track} error={error} onClose={() => { setModal(null); setError(""); }} onSave={(enabled, recipients, options) => persist((current) => setAgendaSharing(current, track, enabled, new Date().toISOString(), recipients, options), enabled ? `Schedule available in the ${track === "ready" ? "client" : "vendor"} preview. No message was sent.` : "Schedule sharing stopped in the local preview.")} />}
    {modal === "export" && <AgendaExportDialog event={event} track={track} ids={rows.map((item) => item.id)} error={error} onClose={() => { setModal(null); setError(""); }} onExport={(audience, vendor) => { try { openAgendaPdf(event, track, audience, rows.map((item) => item.id), vendor); setError(""); return true; } catch (problem) { setError(problem instanceof Error ? problem.message : "PDF export couldn’t be opened."); return false; } }} />}
    <DeleteConfirmation open={Boolean(deleting)} onOpenChange={(open) => { if (!open) { setDeleting(null); setError(""); } }} title="Delete activity?" description={`“${deleting?.title || "This activity"}” will be permanently removed from this schedule. This can’t be undone.`} error={error} onConfirm={() => deleting ? persist((current) => removeAgendaActivity(current, deleting.id, deleting.agenda.updatedAt), "Activity deleted.") : false} />
  </div>;
}
