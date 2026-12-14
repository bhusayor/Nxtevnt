import { eventDayOffset } from "./event-weather";
import { isEventCancelled, type PlannerEvent } from "./planner-events";
import type { BookingSettings } from "./planner-profile-types";

export function availabilityBookings(booking: BookingSettings, events: readonly PlannerEvent[]) {
  return [
    ...events.filter(event => event.stage !== "prospect" && !isEventCancelled(event) && event.date).map(event => ({ id: event.id, title: event.name, date: event.date, custom: false })),
    ...(booking.customBookings ?? []).map(event => ({ ...event, custom: true })),
  ];
}

export function profileUnavailable(booking: BookingSettings, events: readonly PlannerEvent[]) {
  const bookings = availabilityBookings(booking, events);
  const counts = new Map<string, number>();
  for (const { date } of bookings) counts.set(date, (counts.get(date) ?? 0) + 1);
  const blocked = new Set(booking.blockedDates);
  return {
    has(date: string) {
      return blocked.has(date) || (counts.get(date) ?? 0) >= (booking.maxPerDay ?? 1) || [...counts.keys()].some(booked => {
        const offset = eventDayOffset(date, booked);
        return offset < 0 && offset >= -(booking.bufferBefore ?? 0) || offset > 0 && offset <= (booking.bufferAfter ?? 0);
      });
    },
  };
}
