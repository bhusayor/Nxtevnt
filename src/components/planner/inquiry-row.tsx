"use client";

import { CalendarDays, Clock3, MapPin, UsersRound } from "@/components/ui/icons";
import type { PlannerInquiry } from "@/lib/planner-business";
import { formatShortEventDate } from "@/lib/planner-events";
import { inquiryContactLinks, inquiryFacts } from "@/lib/inquiry-details";
import { localEventToday } from "@/lib/event-weather";
import { cn } from "@/lib/utils/cn";
import { AttentionContactActions } from "./attention-contact-actions";

export function InquiryRow({ inquiry, onOpen }: { inquiry: PlannerInquiry; onOpen: () => void }) {
  const facts = inquiryFacts(inquiry);
  const initials = inquiry.name.trim().split(/\s+/).slice(0, 2).map(n => n[0]).join("").toUpperCase();
  return <article className="flex h-[72px] min-w-0 items-center gap-3 px-3 text-left">
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#eaf1ed] text-sm font-semibold text-brand-primary" aria-hidden="true">{initials}</span>
    <div className="min-w-0 flex-1"><div className="flex min-w-0 items-center gap-2 overflow-hidden">
      <span className="max-w-[45%] shrink-0 truncate text-sm font-semibold" title={inquiry.name}>{inquiry.name}</span>
      <span className="truncate rounded-full bg-[#f0f3f4] px-2 py-0.5 text-xs text-text-secondary">{facts.eventType}</span>
      {inquiry.followUpDate && <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs", inquiry.followUpDate < localEventToday() ? "bg-error-soft text-error" : "bg-[#fff2de] text-[#8b652e]")}>Follow up {formatShortEventDate(inquiry.followUpDate)}</span>}
    </div>
      <div className="mt-1 flex min-w-0 gap-3 overflow-hidden text-sm text-text-secondary">{[{ icon: CalendarDays, label: "Preferred event date", value: facts.eventDate }, { icon: MapPin, label: "Location", value: facts.location }, { icon: UsersRound, label: "Guest size", value: facts.guests }, { icon: Clock3, label: "Received", value: `Received ${facts.received}` }].map(({ icon: Icon, label, value }) => <span key={label} className="inline-flex min-w-0 shrink-0 items-center gap-1" title={`${label}: ${value}`}><Icon className="size-3.5 shrink-0" /><span className={label === "Location" ? "max-w-40 truncate" : "truncate"}><span className="sr-only">{label}: </span>{value}</span></span>)}</div>
    </div>
    <AttentionContactActions name={inquiry.name} links={inquiryContactLinks(inquiry)} kind="inquiry" onOpen={onOpen} />
  </article>;
}
