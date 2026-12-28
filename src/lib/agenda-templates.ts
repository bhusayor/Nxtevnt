"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { PlannerEvent } from "./planner-events";
import { agendaDateOffset, agendaDateTimeAt, agendaStartMinute, agendaTimeEditOffset, agendaTimesOverlap, agendaWindow, eventAgenda, saveAgendaActivity, shiftAgendaDate, timeMinutes, type AgendaActivity, type AgendaFields, type AgendaTimeEdit, type AgendaTrack } from "./event-agenda";

export type AgendaTemplateRow = { title: string; time: string; anchorOffset?: number; fields: Omit<AgendaFields, "date" | "updatedAt"> };
export type AgendaTemplate = { id: string; name: string; description: string; track: AgendaTrack; rows: AgendaTemplateRow[]; custom?: boolean };
const row = (track: AgendaTrack, title: string, time: string, duration: number, extra: Partial<AgendaTemplateRow["fields"]> = {}, anchorOffset?: number): AgendaTemplateRow => ({ title, time, anchorOffset, fields: { track, dayOffset: 0, duration, visibility: track === "vendor" ? "vendors" : track === "ready" ? "priority" : "guests", ...extra } });
export const starterAgendaTemplates: AgendaTemplate[] = [
  { id: "wedding-program", name: "Wedding reception", description: "A welcoming flow from arrivals to the final dance.", track: "program", rows: [row("program", "Doors open & welcome drinks", "17:00", 30, {}, 0), row("program", "Welcome & introductions", "17:30", 15, { personnel: "MC" }, 30), row("program", "Couple entrance", "17:45", 15, { clientInvolvement: "Couple" }, 45), row("program", "Dinner service", "18:00", 60, {}, 60), row("program", "Speeches & toasts", "19:00", 30, { personnel: "MC", clientInvolvement: "Family" }, 120), row("program", "First dance", "19:30", 15, { clientInvolvement: "Couple" }, 150), row("program", "Open dance floor", "19:45", 90, { personnel: "DJ" }, 165), row("program", "Closing & guest departure", "21:15", 15, {}, 255)] },
  { id: "conference-program", name: "Conference & corporate event", description: "Registration, opening remarks, sessions and networking.", track: "program", rows: [row("program", "Guest registration", "09:00", 30, {}, 0), row("program", "Welcome & opening remarks", "09:30", 15, { personnel: "Host" }, 30), row("program", "Keynote session", "09:45", 45, { personnel: "Keynote speaker" }, 45), row("program", "Refreshment break", "10:30", 20, {}, 90), row("program", "Panel discussion", "10:50", 60, { personnel: "Moderator, panellists" }, 110), row("program", "Networking & close", "11:50", 40, {}, 170)] },
  { id: "vendor-setup", name: "Reception load-in & setup", description: "A day-before décor setup, followed by arrivals, checks and handover on event day.", track: "vendor", rows: [row("vendor", "Décor installation", "10:00", 360, { dayOffset: -1, vendorTeam: "Décor team", location: "Main hall", setupStatus: "tentative" }), row("vendor", "Furniture & rentals arrival", "08:00", 60, { vendorTeam: "Rentals team", location: "Loading bay", setupStatus: "tentative" }), row("vendor", "Sound & lighting setup", "10:00", 120, { vendorTeam: "Production team", location: "Stage", setupStatus: "tentative" }), row("vendor", "Catering load-in", "12:00", 90, { vendorTeam: "Catering team", location: "Kitchen", setupStatus: "tentative" }), row("vendor", "Sound check", "14:00", 60, { vendorTeam: "Production team", location: "Stage", setupStatus: "tentative" }), row("vendor", "Final venue walkthrough", "15:00", 30, { vendorTeam: "Planning team", visibility: "planner", setupStatus: "tentative" })] },
  { id: "vendor-corporate", name: "Corporate production setup", description: "A clear run-in for registration, staging, AV and catering teams.", track: "vendor", rows: [row("vendor", "AV & stage load-in", "06:00", 90, { vendorTeam: "Production team", setupStatus: "tentative" }), row("vendor", "Registration desk setup", "07:00", 45, { vendorTeam: "Registration team", setupStatus: "tentative" }), row("vendor", "Catering station setup", "07:30", 45, { vendorTeam: "Catering team", setupStatus: "tentative" }), row("vendor", "Microphone & presentation checks", "08:00", 30, { vendorTeam: "Production team", setupStatus: "tentative" })] },
  { id: "wedding-prep", name: "Wedding morning", description: "Preparation, dressing, portraits and a little breathing room before departure.", track: "ready", rows: [row("ready", "Hair & makeup begins", "08:00", 150, { personGroup: "Bride & bridal party", responsible: "Glam team", location: "Bridal suite" }), row("ready", "Groom preparation", "09:30", 60, { personGroup: "Groom & groomsmen", location: "Groom suite" }), row("ready", "Bridal party dressing", "10:30", 45, { personGroup: "Bridal party", location: "Bridal suite" }), row("ready", "Family photographs", "11:15", 45, { personGroup: "Family", responsible: "Photographer", visibility: "client" }), row("ready", "Couple portraits", "12:00", 45, { personGroup: "Couple", responsible: "Photographer", visibility: "client" }), row("ready", "Final touch-ups & departure", "12:45", 30, { personGroup: "Wedding party" })] },
  { id: "speaker-prep", name: "Hosts & speakers", description: "Arrival, preparation and a final briefing before going on stage.", track: "ready", rows: [row("ready", "Host & speaker arrival", "07:30", 15, { personGroup: "Hosts & speakers", visibility: "client" }), row("ready", "Wardrobe & grooming", "07:45", 30, { personGroup: "Hosts & speakers", location: "Green room" }), row("ready", "Programme briefing", "08:15", 20, { personGroup: "Hosts & speakers", responsible: "Stage manager", visibility: "client" }), row("ready", "Mic fitting & standby", "08:35", 15, { personGroup: "Hosts & speakers", responsible: "AV lead", visibility: "client" })] },
];
const key = "nxtevnt.planner.agenda-templates.v1", changeEvent = "nxtevnt:agenda-templates-changed";
function raw() { if (typeof window === "undefined") return "[]"; try { return window.localStorage.getItem(key) || "[]"; } catch { return "[]"; } }
function parse(value: string): AgendaTemplate[] { try { const data = JSON.parse(value); return Array.isArray(data) ? data.filter((entry) => entry && typeof entry.id === "string" && typeof entry.name === "string" && ["program", "vendor", "ready"].includes(entry.track) && Array.isArray(entry.rows) && entry.rows.every((item: AgendaTemplateRow) => item && typeof item.title === "string" && typeof item.time === "string" && item.fields && item.fields.track === entry.track)) : []; } catch { return []; } }
function subscribe(callback: () => void) { window.addEventListener(changeEvent, callback); window.addEventListener("storage", callback); return () => { window.removeEventListener(changeEvent, callback); window.removeEventListener("storage", callback); }; }
export function useAgendaTemplates() { const value = useSyncExternalStore(subscribe, raw, () => "[]"); return useMemo(() => [...starterAgendaTemplates, ...parse(value)], [value]); }
export type AgendaTemplateTiming = "match" | "template" | "custom";
export type AgendaTemplateOptions = { timing: AgendaTemplateTiming; customTime?: string; timeEdit?: AgendaTimeEdit; replace?: boolean };

export function previewAgendaTemplate(event: PlannerEvent, template: AgendaTemplate, options: AgendaTemplateOptions) {
  const existing = eventAgenda(event).filter((item) => item.agenda.track === template.track);
  const original: AgendaActivity[] = template.rows.map((entry, index) => ({
    id: String(index), title: entry.title, time: entry.time,
    agenda: { ...entry.fields, track: template.track, date: shiftAgendaDate(event.date, entry.fields.dayOffset ?? 0) },
  }));
  original.sort((a, b) => agendaStartMinute(a) - agendaStartMinute(b));
  const window = agendaWindow(original);
  const empty = { activities: [], overlaps: [], existingCount: existing.length };
  if (!window || original.some((item) => !Number.isFinite(agendaStartMinute(item)))) return empty;

  const eventTime = timeMinutes(event.startTime || "");
  const offset = options.timing === "custom"
    ? agendaTimeEditOffset(window, options.timeEdit ?? { edge: "start", time: options.customTime || "" })
    : options.timing === "match" && eventTime >= 0 ? eventTime - timeMinutes(original[0].time) : 0;
  if (!Number.isFinite(offset)) return empty;

  const activities = original.map((item) => {
    const { date, time } = agendaDateTimeAt(agendaStartMinute(item) + offset);
    return { ...item, time, agenda: { ...item.agenda, date, dayOffset: agendaDateOffset(date, event.date) } };
  });
  const overlaps = options.replace ? [] : activities.filter((item) => existing.some((other) => agendaTimesOverlap(item, other)));
  return { activities, overlaps, existingCount: existing.length };
}

export function applyAgendaTemplate(event: PlannerEvent, template: AgendaTemplate, at: string, makeId = () => crypto.randomUUID(), options: AgendaTemplateOptions = { timing: "match" }) {
  const { activities } = previewAgendaTemplate(event, template, options);
  if (!activities.length) throw new Error("Choose a template with valid activity times and enter a start or end time.");
  let next = options.replace
    ? { ...event, sections: { ...event.sections, agenda: event.sections.agenda.filter((item) => (item.agenda?.track ?? "program") !== template.track) } }
    : event;
  const usedIds = new Set(event.sections.agenda.map((item) => item.id));
  for (const activity of activities) {
    const id = makeId();
    if (usedIds.has(id)) throw new Error("The template couldn’t be loaded. Please try again.");
    usedIds.add(id);
    next = saveAgendaActivity(next, { ...activity, id }, at);
  }
  return next;
}
export function saveAgendaTemplate(event: PlannerEvent, track: AgendaTrack, name: string) {
  const clean = name.trim().replace(/\s+/g, " "); if (clean.length < 3 || clean.length > 80) throw new Error("Use a template name of 3–80 characters.");
  const saved = parse(raw()); if ([...starterAgendaTemplates, ...saved].some((item) => item.name.toLocaleLowerCase() === clean.toLocaleLowerCase())) throw new Error("A template with this name already exists.");
  const items = eventAgenda(event).filter((item) => item.agenda.track === track); if (!items.length) throw new Error("Add an activity before saving a template.");
  if (items.some((item) => timeMinutes(item.time) < 0)) throw new Error("Set a start time for every activity before saving a template.");
  const template: AgendaTemplate = { id: crypto.randomUUID(), name: clean, custom: true, track, description: "Your saved activity structure and timings. Personal details aren’t included.", rows: items.map((item) => ({ title: item.title, time: item.time, fields: { track, duration: item.agenda.duration, dayOffset: agendaDateOffset(item.agenda.date, event.date), visibility: item.agenda.visibility, setupStatus: track === "vendor" ? "tentative" : undefined } })) };
  window.localStorage.setItem(key, JSON.stringify([...saved, template])); window.dispatchEvent(new Event(changeEvent)); return template;
}

export function createAgendaTemplate(input: Omit<AgendaTemplate, "id" | "custom">, previous?: AgendaTemplate) {
  const name = input.name.trim().replace(/\s+/g, " ");
  const saved = parse(raw());
  if (previous && (starterAgendaTemplates.some(item => item.id === previous.id) || !saved.some(item => item.id === previous.id))) throw Error("System templates cannot be edited. Edit a copy instead.");
  if (previous && JSON.stringify(saved.find(item => item.id === previous.id)) !== JSON.stringify(previous)) throw Error("This template changed. Close and reopen it before editing.");
  if (name.length < 3 || name.length > 80) throw Error("Use a template name of 3–80 characters.");
  if ([...starterAgendaTemplates, ...saved].some(item => item.id !== previous?.id && item.name.toLowerCase() === name.toLowerCase())) throw Error("A template with this name already exists.");
  if (!["program", "vendor", "ready"].includes(input.track) || !input.rows.length || input.rows.some(item => !item.title.trim() || timeMinutes(item.time) < 0 || !Number.isInteger(item.fields.duration) || item.fields.duration < 1 || item.fields.duration > 1440 || (!Number.isSafeInteger(item.fields.dayOffset ?? 0) || Math.abs(item.fields.dayOffset ?? 0) > 3650))) throw Error("Give each activity a name, start time and duration of 1–1,440 minutes.");
  const template: AgendaTemplate = { ...input, id: previous?.id ?? crypto.randomUUID(), name, description: input.description.trim(), custom: true, rows: input.rows.map(item => ({ ...item, title: item.title.trim(), fields: { ...item.fields, track: input.track } })) };
  window.localStorage.setItem(key, JSON.stringify(previous ? saved.map(item => item.id === previous.id ? template : item) : [...saved, template])); window.dispatchEvent(new Event(changeEvent)); return template;
}

export function deleteAgendaTemplate(id: string) {
  if (starterAgendaTemplates.some(item => item.id === id)) throw Error("System templates cannot be deleted.");
  const saved = parse(raw());
  window.localStorage.setItem(key, JSON.stringify(saved.filter(item => item.id !== id)));
  window.dispatchEvent(new Event(changeEvent));
}
