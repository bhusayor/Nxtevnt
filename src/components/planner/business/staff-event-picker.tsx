"use client";

import { useId, useState } from "react";
import { CalendarDays, LockSimple, X } from "@/components/ui/icons";
import { SearchInput } from "@/components/ui/search-input";
import { formatShortEventDate, type PlannerEvent } from "@/lib/planner-events";
import type { PlannerTeamMember } from "@/lib/planner-team";
import { automaticStaffAssignment } from "@/lib/staff-event-assignments";
import { cn } from "@/lib/utils/cn";

type Props = {
  events: readonly PlannerEvent[];
  selected: readonly string[];
  onChange: (ids: string[]) => void;
  member?: Pick<PlannerTeamMember, "id" | "name">;
};

export function StaffEventPicker({ events, selected, onChange, member }: Props) {
  const [query, setQuery] = useState("");
  const id = useId();
  const available = events.filter(event => !event.cancelledAt && event.stage !== "prospect");
  const automatic = (event: PlannerEvent) => member ? automaticStaffAssignment(member, event) : undefined;
  const chosen = available.filter(event => selected.includes(event.id) || automatic(event));
  const visible = available.filter(event => `${event.name} ${event.clientName} ${event.date}`.toLowerCase().includes(query.trim().toLowerCase()));
  const toggle = (eventId: string) => onChange(selected.includes(eventId) ? selected.filter(id => id !== eventId) : [...selected, eventId]);
  return <fieldset className="min-w-0 space-y-3 rounded-xl border border-border-subtle bg-white p-4">
    <legend className="px-1 text-sm font-semibold">Assigned events <span aria-live="polite" className="ml-1 text-brand-primary">· {chosen.length} selected</span></legend>
    <p id={`${id}-hint`} className="text-sm leading-5 text-text-secondary">Choose as many events as they need. You can add or remove events later.</p>
    {chosen.length > 0 && <ul aria-label="Selected events" className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">{chosen.map(event => <li key={event.id} className="flex max-w-full items-center gap-1 rounded-lg bg-[#eaf2ee] pl-2.5 text-brand-primary"><span className="min-w-0 truncate text-sm" title={event.name}>{event.name}</span>{automatic(event) ? <span title={`${automatic(event)} · change this assignment in the event`} className="grid size-9 shrink-0 place-items-center"><LockSimple aria-hidden="true" className="size-3.5" /></span> : <button type="button" aria-label={`Remove ${event.name} assignment`} onClick={() => toggle(event.id)} className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-brand-primary/10"><X aria-hidden="true" className="size-4" /></button>}</li>)}</ul>}
    <SearchInput aria-label="Search events to assign" aria-describedby={`${id}-hint`} placeholder="Search events or clients" value={query} onChange={event => setQuery(event.target.value)} onClear={() => setQuery("")} />
    <div className="max-h-60 overflow-y-auto overscroll-contain rounded-lg border border-border-subtle">
      {visible.map(event => { const reason = automatic(event), checked = selected.includes(event.id) || Boolean(reason); return <label key={event.id} className={cn("flex min-h-16 items-center gap-3 border-b border-border-subtle px-3 py-2 last:border-0", checked ? "bg-[#f0f7f3]" : "hover:bg-[#f7f7f7]", reason ? "cursor-default" : "cursor-pointer")}>
        <input type="checkbox" aria-label={`Assign ${event.name}`} checked={checked} disabled={Boolean(reason)} onChange={() => toggle(event.id)} className="size-6 shrink-0 accent-[#254e3f]" />
        <CalendarDays aria-hidden="true" className="size-5 shrink-0 text-[#527da8]" />
        <span className="min-w-0 flex-1"><span className="block break-words text-sm font-medium">{event.name}</span><span className="mt-0.5 block text-sm text-text-tertiary">{formatShortEventDate(event.date)}{reason ? ` · ${reason}` : ""}</span></span>
      </label>; })}
      {!visible.length && <p className="p-4 text-sm text-text-secondary">{available.length ? "No events match your search." : "No events yet. You can assign events after creating one."}</p>}
    </div>
    {member && chosen.some(event => automatic(event)) && <p className="text-sm leading-5 text-text-tertiary">Lead-planner and task assignments are included automatically. Change those inside the event.</p>}
    {!chosen.length && <p className="text-sm text-text-tertiary">No events selected. You can assign them later.</p>}
  </fieldset>;
}
