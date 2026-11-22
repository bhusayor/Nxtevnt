"use client";


import { UsersRound } from "@/components/ui/icons";
import { formatEventDate, type PlannerEvent } from "@/lib/planner-events";

export function EventGuestSummary({ event }: { event: PlannerEvent }) {
  return <section className="overflow-hidden rounded-2xl border border-border-subtle bg-white"><div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle p-5 sm:p-6"><div><span className="flex size-11 items-center justify-center rounded-xl bg-[#eef4fa] text-[#577c9d]"><UsersRound className="size-6" aria-hidden="true" /></span><h2 className="mt-4 text-xl font-semibold">Guest planning</h2><p className="mt-2 text-xs leading-6 text-text-secondary">The people you’re planning this experience for.</p></div></div><div className="grid gap-5 p-5 sm:grid-cols-3 sm:p-6"><div><p className="text-xs text-text-tertiary">Expected guest size</p><p className="mt-2 text-3xl font-semibold">{event.guestCount ? Number(event.guestCount).toLocaleString() : "Not set"}</p></div><div><p className="text-xs text-text-tertiary">Event date</p><p className="mt-2 text-sm font-semibold">{formatEventDate(event.date, { day: "numeric", month: "long", year: "numeric" })}</p></div><div><p className="text-xs text-text-tertiary">Client / host</p><p className="mt-2 text-sm font-semibold">{event.clientName || "Not added yet"}</p></div></div><p className="border-t border-border-subtle px-5 py-4 text-xs leading-6 text-text-secondary sm:px-6">This is your planning guest estimate. A named guest list and RSVP workflow will be added separately.</p></section>;
}

export { EventControlRoom } from "./event-control-room";
