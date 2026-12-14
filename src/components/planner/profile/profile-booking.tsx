"use client";

import { CalendarDays, CalendarCheck, Check, Info } from "@/components/ui/icons";
import { Switch } from "@/components/ui/switch";
import type { PlannerProfile } from "@/lib/planner-profile-types";
import { cn } from "@/lib/utils/cn";
import { ProfileTextField, ProfileSection, type ProfileUpdate } from "./profile-fields";

export function ProfileBooking({ profile, update }: { profile: PlannerProfile; update: ProfileUpdate }) {
  const booking = profile.booking;
  const enabled = booking.requestToBook || booking.instantBook;
  const patch = (values: Partial<typeof booking>) => update((current) => ({ ...current, booking: { ...current.booking, ...values } }));
  return <div className="space-y-5"><ProfileSection title="Booking options" description={enabled ? [booking.requestToBook && "Request to book", booking.instantBook && "Instant book"].filter(Boolean).join(" · ") : "Clients can request a quote."} icon={CalendarCheck}>
    <div className="space-y-6"><Switch label="Allow request to book" description="Clients request a date. You accept within 48 hours, then they pay the deposit." checked={booking.requestToBook} onCheckedChange={(value) => patch({ requestToBook: value })} /><Switch label="Allow instant book" description="Clients pay the deposit immediately to reserve an available date." checked={booking.instantBook} onCheckedChange={(value) => patch({ instantBook: value })} />{!enabled && <p className="flex items-start gap-2 rounded-xl bg-[#f4f5f6] px-3 py-3 text-xs leading-5 text-text-secondary"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />Both options are off. Your page will show “Request a quote”.</p>}
      <fieldset className={cn("rounded-2xl border border-border-subtle p-4", !enabled && "opacity-60")} disabled={!enabled}><legend className="px-1 text-xs font-medium text-text-secondary">Deposit to hold a date</legend><div className="flex gap-2">{([25, 50, 100] as const).map((value) => <button key={value} type="button" aria-pressed={booking.deposit === value} onClick={() => patch({ deposit: value })} className={cn("inline-flex min-h-10 items-center gap-1 rounded-xl border px-4 text-xs font-semibold", booking.deposit === value ? "border-[#b8cfa7] bg-[#ebf4e3] text-[#618247]" : "border-border-subtle bg-white text-text-secondary")}>{booking.deposit === value && <Check className="size-3.5" />}{value}%</button>)}</div><p className="mt-3 text-xs leading-5 text-text-tertiary">Clients pay this share of the package price to reserve their date.</p></fieldset>
      <ProfileTextField label="Refund & cancellation policy" value={booking.cancellation} multiline maxLength={2000} placeholder="Describe your refund window, deposit policy and cancellation terms." onSave={(value) => patch({ cancellation: value })} /><ProfileTextField label="Full booking terms & conditions" value={booking.terms} multiline maxLength={5000} placeholder="Add the agreement, payment, guest count, postponement and other terms your business uses." onSave={(value) => patch({ terms: value })} />
    </div>
  </ProfileSection><ProfileSection title="Availability on your page" description={booking.showAvailability ? "Availability is visible. Clients see free or unavailable, never your event details." : "Your availability is hidden from your profile."} icon={CalendarDays}>
    <Switch label="Show my availability" description="Show availability on your page and appear in date-filtered directory results." checked={booking.showAvailability} onCheckedChange={(value) => patch({ showAvailability: value })} />
  </ProfileSection></div>;
}
