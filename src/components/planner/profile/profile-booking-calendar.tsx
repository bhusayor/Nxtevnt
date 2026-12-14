"use client";

import { useState, type FormEvent } from "react";
import { CalendarCheck, CalendarDays, ChevronLeft, ChevronRight, Trash2 } from "@/components/ui/icons";
import { ServiceDialog } from "@/components/planner/guest-services/service-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { localEventToday } from "@/lib/event-weather";
import { dateKey } from "@/lib/planner-dashboard";
import { formatEventDate, usePlannerEvents } from "@/lib/planner-events";
import { availabilityBookings, profileUnavailable } from "@/lib/profile-availability";
import type { BookingSettings, PlannerProfile } from "@/lib/planner-profile-types";
import { cn } from "@/lib/utils/cn";
import { ProfileSection, type ProfileUpdate } from "./profile-fields";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const tones = { Available: "bg-white text-text-secondary", Booked: "bg-[#f9efdb] text-[#81581e]", Unavailable: "bg-[#eeeef2] text-[#5e6170]", Today: "bg-brand-primary text-white" };

export function ProfileBookingCalendar({ profile, update }: { profile: PlannerProfile; update: ProfileUpdate }) {
  const today = localEventToday(profile.timeZone);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [dialog, setDialog] = useState<"block" | "booking">();
  const [date, setDate] = useState(today);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const events = usePlannerEvents();
  const booking = profile.booking;
  const entries = availabilityBookings(booking, events);
  const unavailable = profileUnavailable(booking, events);
  const dateList = new Map<string, typeof entries>();
  for (const entry of entries) dateList.set(entry.date, [...(dateList.get(entry.date) ?? []), entry]);
  const first = new Date(`${month}-01T12:00:00`);
  const start = (first.getDay() + 6) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const patch = (change: (current: BookingSettings) => BookingSettings) => update(profile => ({ ...profile, booking: change(profile.booking) }));

  function open(kind: "block" | "booking") {
    setDialog(kind); setName(""); setDate(selected); setMessage("");
  }
  function apply(form: FormEvent) {
    form.preventDefault();
    if (!date || !dialog || dialog === "booking" && !name.trim()) return;
    const saved = patch(current => dialog === "block"
      ? { ...current, blockedDates: [...new Set([...current.blockedDates, date])].sort() }
      : { ...current, customBookings: [...(current.customBookings ?? []), { id: crypto.randomUUID(), title: name.trim(), date }] });
    if (!saved) { setMessage("This change couldn’t be saved. Try again."); return; }
    setSelected(date); setMonth(date.slice(0, 7)); setDialog(undefined);
  }

  function savePreferences(form: FormEvent<HTMLFormElement>) {
    form.preventDefault();
    const data = new FormData(form.currentTarget);
    const preferences = { maxPerDay: Number(data.get("maxPerDay")), bufferBefore: Number(data.get("bufferBefore")), bufferAfter: Number(data.get("bufferAfter")) };
    setMessage(patch(current => ({ ...current, ...preferences })) ? "Booking preferences saved." : "Booking preferences couldn’t be saved.");
  }

  return <div className="space-y-5">
    <ProfileSection title="Availability calendar" description="Review booked dates, days off and bookings outside NXTEVNT." icon={CalendarDays}
      action={<div className="flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" onClick={() => open("block")}>Add calendar block</Button><Button type="button" size="sm" onClick={() => open("booking")}>Add custom booking</Button></div>}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" className="size-8 px-0" variant="outline" aria-label="Previous month" onClick={() => setMonth(dateKey(new Date(first.getFullYear(), first.getMonth() - 1, 1)).slice(0,7))}><ChevronLeft className="size-4" /></Button>
          <Button type="button" size="sm" className="size-8 px-0" variant="outline" aria-label="Next month" onClick={() => setMonth(dateKey(new Date(first.getFullYear(), first.getMonth() + 1, 1)).slice(0,7))}><ChevronRight className="size-4" /></Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => { setMonth(today.slice(0, 7)); setSelected(today); }}>Today</Button>
          <h3 aria-live="polite" className="text-sm font-semibold">{first.toLocaleDateString("en-NG", { month: "long", year: "numeric" })}</h3>
        </div>
        <ul className="flex flex-wrap gap-2">{Object.entries(tones).map(([status, tone]) => <li key={status} className={cn("rounded-md border border-border-subtle px-2 py-1 text-[0.6875rem]", tone)}>{status}</li>)}</ul>
      </div>
      <table className="w-full table-fixed overflow-hidden rounded-xl border border-border-subtle text-xs" aria-label="Availability calendar">
        <thead className="bg-background-subtle">{<tr>{weekdays.map(day => <th key={day} scope="col" className="py-2 font-medium text-text-secondary">{day}</th>)}</tr>}</thead>
        <tbody>{Array.from({ length: Math.ceil((start + days) / 7) }, (_, row) => <tr key={row}>{weekdays.map((day, column) => {
          const number = row * 7 + column - start + 1;
          if (number < 1 || number > days) return <td className="border border-border-subtle bg-background-subtle" key={day} />;
          const key = `${month}-${String(number).padStart(2, "0")}`;
          const bookings = dateList.get(key);
          const status = bookings?.length ? "Booked" : unavailable.has(key) ? "Unavailable" : "Available";
          return <td key={day} className="border border-border-subtle p-0 align-top">
            <button type="button" aria-label={`${formatEventDate(key)}, ${status}`} aria-pressed={selected === key} aria-current={key === today ? "date" : undefined} onClick={() => setSelected(key)} className={cn("flex min-h-12 w-full flex-col items-start gap-1 p-1.5 text-left transition hover:brightness-95 sm:min-h-19 sm:p-2", tones[status], selected === key && "ring-2 ring-inset ring-brand-primary")}>
              <span className={cn("flex size-5 items-center justify-center rounded-full", key === today && tones.Today)}>{number}</span>
              {bookings && <span className="hidden w-full truncate text-[0.625rem] sm:block">{bookings[0].title}{bookings.length > 1 && ` +${bookings.length - 1}`}</span>}
            </button>
          </td>;
        })}</tr>)}</tbody>
      </table>
      <div className="mt-4 rounded-xl bg-background-subtle p-3">
        <p className="text-sm font-semibold">{formatEventDate(selected)}</p>
        {(dateList.get(selected) ?? []).map(entry => <div className="mt-2 flex items-center justify-between gap-2 text-sm" key={entry.id}><span>{entry.title} <span className="text-xs text-text-tertiary">· {entry.custom ? "Custom booking" : "NXTEVNT event"}</span></span>{entry.custom && <button type="button" aria-label={`Remove ${entry.title}`} onClick={() => patch(current => ({ ...current, customBookings: current.customBookings?.filter(booking => booking.id !== entry.id) }))} className="rounded p-1.5 text-error hover:bg-error-soft"><Trash2 className="size-4" /></button>}</div>)}
        {booking.blockedDates.includes(selected) ? <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => patch(current => ({ ...current, blockedDates: current.blockedDates.filter(date => date !== selected) }))}>Remove calendar block</Button> : !dateList.has(selected) && <p className="mt-1 text-xs text-text-secondary">{unavailable.has(selected) ? "Kept free by your booking preferences" : "Available"}</p>}
      </div>
    </ProfileSection>
    <ProfileSection title="Booking preferences" icon={CalendarCheck}>
      <form onSubmit={savePreferences} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Input type="number" label="Most bookings in a day" name="maxPerDay" required min={1} max={50} defaultValue={booking.maxPerDay ?? 1} />
          <Input type="number" label="Days free before an event" name="bufferBefore" required min={0} max={90} defaultValue={booking.bufferBefore ?? 0} />
          <Input type="number" label="Days free after an event" name="bufferAfter" required min={0} max={90} defaultValue={booking.bufferAfter ?? 0} />
        </div>
        <Button type="submit" size="sm" variant="outline">Save booking preferences</Button>
        {!dialog && message && <p role="status" className="text-xs text-text-secondary">{message}</p>}
      </form>
    </ProfileSection>
    {dialog && <ServiceDialog title={dialog === "block" ? "Add calendar block" : "Add custom booking"} description={dialog === "block" ? "Mark a day as unavailable." : "Add an event booked outside NXTEVNT."} onClose={() => setDialog(undefined)}>
      <form className="space-y-4" onSubmit={apply}>
        {dialog === "booking" && <Input label="Booking name" required maxLength={100} value={name} onChange={e => setName(e.target.value)} />}
        <Input label="Date" type="date" required value={date} onChange={e => setDate(e.target.value)} />
        {message && <p role="alert" className="text-sm text-error">{message}</p>}
        <Button type="submit" size="sm">{dialog === "block" ? "Block date" : "Save booking"}</Button>
      </form>
    </ServiceDialog>}
  </div>;
}
