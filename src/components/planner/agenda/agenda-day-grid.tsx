"use client";

import { useLayoutEffect, useRef } from "react";
import { calendarDayBlocks, calendarStartHour, type AgendaHourlyRange } from "@/lib/agenda-calendar";
import { agendaDateLabel, agendaTimeRange, clockLabel, type AgendaActivity } from "@/lib/event-agenda";
import { cn } from "@/lib/utils/cn";

const hours = Array.from({ length: 24 }, (_, hour) => hour);
const hourHeight = 72;
const pixelsPerMinute = hourHeight / 60;
const heading = "sticky top-0 z-20 min-w-0 border-b border-border-subtle bg-[#fafbf9]";
const dateLabel = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const gridLabels = { event: "Event day by hour", three: "3 Day calendar by hour", week: "Week calendar by hour" };
const activityTone = {
  program: "border-[#cddfd1] bg-[#eaf4ec] text-[#254f38] hover:bg-[#deeee1]",
  vendor: "border-[#e5d5bb] bg-[#f8f1e6] text-[#765d33] hover:bg-[#f1e6d3]",
  ready: "border-[#d5dfec] bg-[#edf3fb] text-[#385b81] hover:bg-[#e1ecfa]",
};

export function AgendaDayGrid({ items, dates, day, eventDate, eventStartTime, range, onDay, onActivity }: {
  items: AgendaActivity[];
  dates: string[];
  day: string;
  eventDate: string;
  eventStartTime?: string;
  range: AgendaHourlyRange;
  onDay: (day: string) => void;
  onActivity: (item: AgendaActivity) => void;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  const activeHeading = useRef<HTMLButtonElement>(null);
  const startHour = calendarStartHour(items, day, eventStartTime);

  useLayoutEffect(() => {
    const panel = scroll.current;
    if (!panel) return;
    panel.scrollTop = startHour * hourHeight;
    const active = activeHeading.current;
    if (active && panel.scrollWidth > panel.clientWidth) {
      const leftEdge = panel.scrollLeft + 56;
      const rightEdge = panel.scrollLeft + panel.clientWidth;
      if (active.offsetLeft < leftEdge || active.offsetLeft + active.offsetWidth > rightEdge) {
        panel.scrollLeft = active.offsetLeft + (active.offsetWidth - panel.clientWidth) / 2;
      }
    }
  }, [day, range, startHour]);

  return <div ref={scroll} role="region" aria-label={gridLabels[range]} tabIndex={0} className="max-h-[32rem] overflow-auto overscroll-y-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary">
    <div style={{ gridTemplateColumns: `3.5rem repeat(${dates.length}, minmax(0, 1fr))` }} className={cn("relative grid", range === "three" && "min-w-[27rem]", range === "week" && "min-w-[46rem]")}>
      <div className={cn(heading, "left-0 z-30 flex items-center justify-center px-1 py-2 text-xs font-semibold text-text-secondary")}>Time</div>
      {range === "event" ? <div className={cn(heading, "border-l px-3 py-2 text-xs font-semibold text-text-secondary")}>Activities</div> : dates.map(date => (
        <button type="button" key={date} ref={date === day ? activeHeading : undefined} aria-label={agendaDateLabel(date)} aria-pressed={date === day} onClick={() => onDay(date)}
          className={cn(heading, "flex min-h-14 flex-col items-center justify-center gap-0.5 border-l px-1.5 py-2 hover:bg-surface-selected focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary", date === day && "bg-[#e8f1e9] text-brand-primary")}>
          <span className="text-xs font-semibold">{dateLabel.format(new Date(`${date}T12:00:00Z`))}</span>
          {date === eventDate && <span className="rounded-full bg-brand-primary px-1.5 py-0.5 text-[0.5625rem] font-semibold text-white">Event day</span>}
        </button>
      ))}
      <div className="sticky left-0 z-10 bg-[#fafbf9]">
        {hours.map(hour => <div key={hour} style={{ height: hourHeight }} className="border-t border-border-subtle px-1 pt-1.5 text-right text-[0.625rem] tabular-nums text-text-secondary sm:px-2">{clockLabel(hour * 60)}</div>)}
      </div>
      {dates.map(date => <div key={date} className={cn("relative min-w-0 border-l border-border-subtle", date === day ? "bg-[#f6faf6]" : "bg-white")}>
        {hours.map(hour => <div key={hour} aria-hidden="true" style={{ height: hourHeight }} className="border-t border-border-subtle" />)}
        {calendarDayBlocks(items, date).map(({ item, top, bottom, lane, lanes }) => {
          const continuing = item.agenda.date !== date;
          const details = `${item.title}, ${agendaTimeRange(item)}${continuing ? ", continued from the previous day" : ""}`;
          return <button key={item.id} type="button" onClick={() => { onDay(date); onActivity(item); }} aria-label={details} title={details}
            style={{ top: top * pixelsPerMinute + 1, height: Math.max(1, (bottom - top) * pixelsPerMinute - 2), left: `calc(${lane / lanes * 100}% + 2px)`, width: `calc(${100 / lanes}% - 4px)` }}
            className={cn("absolute flex min-w-0 flex-col justify-center overflow-hidden rounded-md border px-1.5 text-left focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-brand-primary", activityTone[item.agenda.track])}>
            <span className="w-full truncate text-[0.6875rem] font-semibold leading-3.5">{item.title}</span>
            {bottom - top >= 30 && <span className="w-full truncate text-[0.625rem] leading-3.5">{continuing ? "Continues from previous day" : agendaTimeRange(item)}</span>}
          </button>;
        })}
      </div>)}
    </div>
  </div>;
}
