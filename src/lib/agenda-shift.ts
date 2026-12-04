import { agendaActivitiesConflict, agendaDateOffset, agendaDateTimeAt, agendaStartMinute, eventAgenda, validAgendaDate, type AgendaActivity, type AgendaTrack } from "./event-agenda";
import type { EventItem, PlannerEvent } from "./planner-events";

export type AgendaTimeChange = {
  id: string;
  at: string;
  by: string;
  minutes: number;
  tracks: Partial<Record<AgendaTrack, number>>;
  reason?: string;
  undoneAt?: string;
};

export function agendaShiftPreview(event: PlannerEvent, ids: ReadonlySet<string>, minutes: number) {
  const rows = eventAgenda(event);
  const selected = rows.filter((item) => ids.has(item.id));
  const stationary = rows.filter((item) => !ids.has(item.id));
  const previews = new Map<string, AgendaActivity>();
  const conflicts = new Map<string, AgendaActivity[]>();
  if (!Number.isSafeInteger(minutes) || !minutes || Math.abs(minutes) > 3650 * 1440) return { previews, conflicts };
  for (const item of selected) {
    const minute = agendaStartMinute(item);
    if (!Number.isFinite(minute)) continue;
    const { date, time } = agendaDateTimeAt(minute + minutes);
    const offset = agendaDateOffset(date, event.date);
    if (!validAgendaDate(date) || item.agenda.dayOffset !== undefined && Math.abs(offset) > 3650) continue;
    const moved = { ...item, time, agenda: { ...item.agenda, date, dayOffset: item.agenda.dayOffset === undefined ? undefined : offset } };
    previews.set(item.id, moved);
    const overlaps = stationary.filter((other) => agendaActivitiesConflict(moved, other));
    if (overlaps.length) conflicts.set(item.id, overlaps);
  }
  return { previews, conflicts };
}

export function commitAgendaShift(current: PlannerEvent, reviewed: PlannerEvent, ids: ReadonlySet<string>, change: AgendaTimeChange) {
  if (current.cancelledAt) throw new Error("Reopen this event before changing its schedule.");
  if (current.date !== reviewed.date || JSON.stringify(current.sections.agenda) !== JSON.stringify(reviewed.sections.agenda)) {
    throw new Error("The schedule changed. Review the latest times before applying your shift.");
  }
  const { previews } = agendaShiftPreview(current, ids, change.minutes);
  if (!previews.size || previews.size !== ids.size) throw new Error("Choose activities with valid times and a different start time.");
  return {
    ...current,
    sections: { ...current.sections, agenda: current.sections.agenda.map((item) => {
      const shifted = previews.get(item.id);
      return shifted ? { ...shifted, agenda: { ...shifted.agenda, updatedAt: change.at } } : item;
    }) },
    agendaTimeChanges: [...(current.agendaTimeChanges ?? []), change],
  };
}

export function undoAgendaShift(current: PlannerEvent, changeId: string, originals: EventItem[], originalDate: string, at: string) {
  if (current.cancelledAt) throw new Error("Reopen this event before changing its schedule.");
  const previous = current.agendaTimeChanges?.find((entry) => entry.id === changeId);
  const byId = new Map(originals.map((item) => [item.id, item]));
  const unchanged = current.sections.agenda.filter((item) => byId.has(item.id) && item.agenda?.updatedAt === previous?.at);
  if (!previous || previous.undoneAt || current.date !== originalDate || unchanged.length !== originals.length) {
    throw new Error("The schedule changed after this move, so it can’t be undone.");
  }
  return {
    ...current,
    sections: { ...current.sections, agenda: current.sections.agenda.map((item) => {
      const original = byId.get(item.id);
      return original ? { ...original, agenda: original.agenda ? { ...original.agenda, updatedAt: at } : undefined } : item;
    }) },
    agendaTimeChanges: current.agendaTimeChanges?.map((entry) => entry.id === changeId ? { ...entry, undoneAt: at } : entry),
  };
}

export function agendaShiftAmount(minutes: number) {
  return `${Math.abs(minutes).toLocaleString("en-NG")} min ${minutes < 0 ? "earlier" : "later"}`;
}
