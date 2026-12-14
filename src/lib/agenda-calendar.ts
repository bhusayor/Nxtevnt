import { agendaStartMinute, shiftAgendaDate, timeMinutes, validAgendaDate, type AgendaActivity } from "./event-agenda";

const minutesPerDay = 24 * 60;
const minimumBlockMinutes = 15;

export type AgendaHourlyRange = "event" | "three" | "week";

export const agendaHourlyRangeDays = { event: 1, three: 3, week: 7 } as const;

export function calendarRangeDates(anchor: string, range: AgendaHourlyRange) {
  const weekday = new Date(`${anchor}T12:00:00Z`).getUTCDay();
  const start = range === "week" ? -((weekday + 6) % 7) : range === "three" ? -1 : 0;
  return Array.from({ length: agendaHourlyRangeDays[range] }, (_, index) => shiftAgendaDate(anchor, start + index)).filter(validAgendaDate);
}

export function calendarDayActivities(items: readonly AgendaActivity[], date: string) {
  const midnight = Date.parse(`${date}T00:00:00Z`) / 60_000;
  return items.filter(item => {
    const start = agendaStartMinute(item);
    return item.agenda.date === date || start < midnight && start + item.agenda.duration > midnight;
  });
}

export function calendarDayBlocks(items: readonly AgendaActivity[], date: string) {
  const midnight = Date.parse(`${date}T00:00:00Z`) / 60_000;
  const blocks = items.flatMap(item => {
    const start = agendaStartMinute(item) - midnight;
    const end = Math.min(minutesPerDay, start + item.agenda.duration);
    if (!Number.isFinite(start) || end <= 0 || start >= minutesPerDay) return [];
    const top = Math.max(0, start);
    const bottom = Math.min(minutesPerDay, Math.max(top + minimumBlockMinutes, end));
    return [{ item, top, bottom, lane: 0, lanes: 1 }];
  }).sort((a, b) => a.top - b.top || b.bottom - a.bottom);

  // Share width only among blocks that touch the same occupied part of the day.
  let groupStart = 0, groupEnd = 0;
  let laneEnds: number[] = [];
  for (const [index, block] of blocks.entries()) {
    if (block.top >= groupEnd) {
      for (const previous of blocks.slice(groupStart, index)) previous.lanes = laneEnds.length;
      groupStart = index;
      laneEnds = [];
    }
    const availableLane = laneEnds.findIndex(end => end <= block.top);
    block.lane = availableLane === -1 ? laneEnds.length : availableLane;
    laneEnds[block.lane] = block.bottom;
    groupEnd = Math.max(groupEnd, block.bottom);
  }
  for (const block of blocks.slice(groupStart)) block.lanes = laneEnds.length;
  return blocks;
}

export function calendarStartHour(items: readonly AgendaActivity[], anchor: string, eventStartTime?: string) {
  const start = calendarDayBlocks(items, anchor)[0]?.top;
  const eventStart = timeMinutes(eventStartTime || "");
  const minute = start ?? (eventStart >= 0 ? eventStart : 9 * 60);
  return Math.max(0, Math.floor(minute / 60) - 1);
}
