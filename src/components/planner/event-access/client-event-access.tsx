"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ShieldCheck } from "@/components/ui/icons";
import { eventAccess, type EventArea } from "@/lib/event-access";
import { useBrowserReady, usePlannerEvents } from "@/lib/planner-events";
import { PlannerClientWebsite } from "../guest-services/planner-client-service";
import { PeopleOnEvent } from "./people-on-event";

export function ClientEventAccess() {
  const ready = useBrowserReady();
  const events = usePlannerEvents().filter(event => event.stage !== "prospect");
  const [selection, setSelection] = useState<{ id: string; area?: EventArea }>();
  const [websiteId, setWebsiteId] = useState<string>();
  const event = events.find(item => item.id === selection?.id);
  const websiteEvent = events.find(item => item.id === websiteId);
  if (!ready || !events.length) return null;
  if (websiteEvent) return <section id="event-access" className="mx-auto w-full max-w-6xl space-y-4 pb-8">
    <Button size="sm" variant="ghost" onClick={() => setWebsiteId(undefined)}>Back to event access</Button>
    <PlannerClientWebsite key={websiteEvent.id} event={websiteEvent} actor="client" />
  </section>;
  return <section id="event-access" className="mx-auto w-full max-w-6xl space-y-3 pb-8">
    <header><h2 className="text-xl font-semibold tracking-tight">People & access</h2><p className="mt-1 text-sm text-text-secondary">Decide who can see and manage each part of your event.</p></header>
    {events.map(item => {
      const access = eventAccess(item);
      const requests = access.requests.filter(request => request.status === "pending").length;
      const invites = access.partners.filter(person => person.status === "waiting").length;
      return <article key={item.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border-subtle bg-white p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#eaf2ed] text-brand-primary"><ShieldCheck className="size-5" /></span>
        <div className="min-w-0 flex-1"><h3 className="text-sm font-semibold">{item.name}</h3>{Boolean(requests || invites) && <p className="mt-0.5 text-xs text-[#805a21]">{[requests ? `${requests} access ${requests === 1 ? "request" : "requests"}` : "", invites ? `${invites} waiting ${invites === 1 ? "invite" : "invites"}` : ""].filter(Boolean).join(" · ")}</p>}</div>
        {item.tier === "premium" && <Button size="sm" variant="ghost" onClick={() => setWebsiteId(item.id)}>Guest website</Button>}
        <Button size="sm" variant="outline" onClick={() => setSelection({ id: item.id })}>Manage access</Button>
      </article>;
    })}
    {event && <PeopleOnEvent key={event.id} event={event} actor="client" initialArea={selection?.area} onClose={() => setSelection(undefined)} />}
  </section>;
}
