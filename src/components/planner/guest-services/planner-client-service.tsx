"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Globe2 } from "@/components/ui/icons";
import { assertAreaEdit, getAreaAccess, type EventActor } from "@/lib/event-access";
import type { GuestWebsiteDesign } from "@/lib/event-guests";
import { guestWebsiteDesigns } from "@/lib/guest-invitations";
import { eventGuestServices, guestServicePath, publicServiceOptionOpen, serviceBookingUrl } from "@/lib/guest-services";
import { getPlannerEventById, updatePlannerEvent, type PlannerEvent } from "@/lib/planner-events";
import { AreaAccessCard, InviteAreaPartner } from "../event-access/area-access";
import { PeopleOnEvent } from "../event-access/people-on-event";
import { ServiceDialog } from "./service-ui";

export function PlannerClientWebsite({ event, actor = "planner", onInvite }: { event: PlannerEvent; actor?: EventActor; onInvite?: () => void }) {
  const [editing, setEditing] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [url, setUrl] = useState("");
  const [design, setDesign] = useState<GuestWebsiteDesign>("classic");
  const [error, setError] = useState("");
  const access = getAreaAccess(event, actor, "website");
  const sharedUrl = event.guestWebsiteUrl && serviceBookingUrl(event.guestWebsiteUrl);
  const websiteDesign = event.guestWebsiteDesign ?? "classic";
  const roomRequestsOpen = !event.cancelledAt && eventGuestServices(event).options.some(option => option.kind === "accommodation" && option.mode === "managed" && publicServiceOptionOpen(option));
  if (access === "none") return null;
  return <div className="space-y-4">
    <header className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-xl bg-[#eaf2ed] text-brand-primary"><Globe2 className="size-5" /></span>
      <div><h2 className="text-2xl font-semibold tracking-tight">Website</h2><p className="mt-1 text-sm text-text-secondary">The event’s guest website.</p></div>
    </header>
    <AreaAccessCard event={event} area="website" actor={actor} />
    <section className="rounded-2xl border border-border-subtle bg-white p-5 sm:p-6">
      <h3 className="text-base font-semibold">Guest website</h3>
      <p className="mt-1 text-sm text-text-secondary">Website design: {guestWebsiteDesigns[websiteDesign].label}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {sharedUrl && <a className="inline-flex min-h-9 items-center rounded-lg border border-border-default px-3 text-sm font-semibold text-brand-primary" href={sharedUrl} target="_blank" rel="noopener noreferrer">Open guest website</a>}
        {roomRequestsOpen && <a className="inline-flex min-h-9 items-center rounded-lg border border-border-default px-3 text-sm font-semibold text-brand-primary" href={guestServicePath(event.id, "accommodation")} target="_blank" rel="noopener noreferrer">Open guest room requests</a>}
        {access === "full" && !event.cancelledAt && <Button size="sm" variant={sharedUrl ? "outline" : "primary"} onClick={() => { setError(""); setUrl(sharedUrl || ""); setDesign(websiteDesign); setEditing(true); }}>Website settings</Button>}
        {!sharedUrl && access === "view" && <p className="text-sm text-text-secondary">The guest website link will appear here once it’s shared.</p>}
      </div>
    </section>
    <InviteAreaPartner onInvite={event.cancelledAt ? undefined : actor === "client" ? () => setInviting(true) : onInvite} />
    {inviting && <PeopleOnEvent event={event} actor="client" initialArea="website" onClose={() => setInviting(false)} />}
    {editing && access === "full" && <ServiceDialog title="Website settings" description="Add the published link and choose the design used on your guest website." onClose={() => setEditing(false)}>
      <form className="space-y-4" onSubmit={e => {
        e.preventDefault();
        try {
          const next = url.trim() ? serviceBookingUrl(url) : undefined;
          if (url.trim() && !next) throw Error("Enter a secure https website link.");
          if (!getPlannerEventById(event.id)) throw Error("This event is unavailable.");
          updatePlannerEvent(event.id, current => {
            assertAreaEdit(current, actor, "website");
            if (current.cancelledAt) throw Error("This event is cancelled.");
            return { ...current, guestWebsiteUrl: next || undefined, guestWebsiteDesign: design };
          });
          setEditing(false);
        } catch (problem) { setError(problem instanceof Error ? problem.message : "Couldn’t save the link."); }
      }}>
        <Input label="Website link" type="url" value={url} placeholder="https://" onChange={e => setUrl(e.target.value)} />
        <label className="block space-y-1.5 text-sm font-medium">
          <span>Website design</span>
          <select value={design} onChange={e => setDesign(e.target.value as GuestWebsiteDesign)} className="block min-h-10 w-full rounded-lg border border-border-default bg-white px-3">
            {Object.entries(guestWebsiteDesigns).map(([value, option]) => <option key={value} value={value}>{option.label}</option>)}
          </select>
          <span className="block text-xs font-normal text-text-secondary">New animated invitations use this design by default.</span>
        </label>
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button><Button type="submit">Save settings</Button></div>
      </form>
    </ServiceDialog>}
  </div>;
}
