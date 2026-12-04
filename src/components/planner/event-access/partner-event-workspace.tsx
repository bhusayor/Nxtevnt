"use client";

import { useState } from "react";
import { Download, LockSimple, UsersRound } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { acceptPartnerInvite, accessLevelNames, areaName, endPartnerAccess, eventAccess, eventAreas, type EventPartner } from "@/lib/event-access";
import { getPlannerEventById, updatePlannerEvent, useBrowserReady, usePlannerEvents, type PlannerEvent } from "@/lib/planner-events";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { serviceNames } from "@/lib/guest-services";
import { EventWorkspace } from "../event-workspace";
import { ServiceDialog } from "../guest-services/service-ui";

function ArchivedPartnerWork({ event, person }: { event: PlannerEvent; person: EventPartner }) {
  const archive = person.archive;
  const date = person.endedAt ? new Date(person.endedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
  function download() {
    const text = [
      event.name, `Access ended ${date}`, "",
      ...(archive?.counts.map(count => `${serviceNames[count.kind]}: ${count.total} requests, ${count.confirmed} confirmed${count.pending === undefined ? "" : `, ${count.pending} pending`}`) ?? []),
      ...(archive?.options.map(option => `${serviceNames[option.kind]} · ${option.title} · ${option.paused ? "Paused" : "Closed"}`) ?? []),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "event-partner-records.txt";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <div className="space-y-5">
    <h1 className="text-2xl font-semibold tracking-tight">{event.name}</h1>
    <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-border-subtle bg-white p-5">
      <LockSimple className="size-6 text-brand-primary" />
      <div className="min-w-0 flex-1"><h2 className="font-semibold">Access ended{date && ` on ${date}`}</h2><p className="mt-1 text-sm text-text-secondary">Your read-only records show the options you added and request counts.</p></div>
      <Button size="sm" variant="outline" leadingIcon={<Download className="size-4" />} onClick={download}>Download your records</Button>
    </section>
    {archive?.counts.map(count => <section className="space-y-3" key={count.kind}>
      <h2 className="font-semibold">{serviceNames[count.kind]}</h2>
      <dl className="grid auto-cols-fr grid-flow-col gap-3 rounded-xl border border-border-subtle bg-white p-4 text-sm"><div><dt className="text-text-secondary">Requests</dt><dd className="text-lg font-semibold">{count.total}</dd></div><div><dt className="text-text-secondary">Confirmed</dt><dd className="text-lg font-semibold">{count.confirmed}</dd></div>{count.pending !== undefined && <div><dt className="text-text-secondary">Pending</dt><dd className="text-lg font-semibold">{count.pending}</dd></div>}</dl>
      <div className="grid gap-3 sm:grid-cols-2">{archive.options.filter(option => option.kind === count.kind).map(option => <article key={option.id} className="rounded-xl border border-border-subtle bg-white p-4">
        <p className="flex flex-wrap items-center justify-between gap-2 font-semibold">{option.title}{option.paused && <span className="rounded-full bg-background-subtle px-2 py-1 text-xs font-medium text-text-secondary">Paused</span>}</p>
        {option.hotelName && <p className="mt-1 text-sm text-text-secondary">{option.hotelName}</p>}
        {option.price > 0 && <p className="mt-1 text-sm text-text-secondary">{formatBudgetMoney(option.price, option.currency)}{option.kind === "accommodation" ? " / night" : ""}</p>}
      </article>)}</div>
    </section>)}
    {!archive?.counts.length && <p className="rounded-xl border border-border-subtle bg-white p-4 text-sm text-text-secondary">You hadn’t added any guest-service records.</p>}
  </div>;
}

export function PartnerEventWorkspace({ token }: { token: string }) {
  const events = usePlannerEvents(), ready = useBrowserReady();
  const [error, setError] = useState("");
  const [leave, setLeave] = useState(false);
  const event = events.find(item => eventAccess(item).partners.some(person => person.token === token));
  const person = event && eventAccess(event).partners.find(item => item.token === token);

  function save(recipe: (current: PlannerEvent) => PlannerEvent) {
    if (!event) return;
    try {
      if (!getPlannerEventById(event.id)) throw Error("This event is unavailable.");
      updatePlannerEvent(event.id, recipe);
      setError("");
      setLeave(false);
    } catch (problem) { setError(problem instanceof Error ? problem.message : "Couldn’t save the change."); }
  }

  return <main className="min-h-dvh bg-[#f4f7f3] px-4 py-8 sm:px-8">
    <div className="mx-auto max-w-6xl space-y-4">
      <p className="text-xs font-semibold uppercase tracking-[.16em] text-brand-primary">NXTEVNT</p>
      {!ready ? <div className="h-44 animate-pulse rounded-xl bg-white" aria-label="Loading invitation" />
        : !event || !person || person.status === "cancelled" ? <section className="mx-auto max-w-lg rounded-2xl border border-border-subtle bg-white p-6 text-center">
          <LockSimple className="mx-auto size-7 text-brand-primary" /><h1 className="mt-3 text-xl font-semibold">Invite unavailable</h1>
          <p className="mt-2 text-sm text-text-secondary">Preview invitations use the browser that created the invite.</p>
        </section> : person.status === "ended" ? <ArchivedPartnerWork event={event} person={person} />
        : person.status === "waiting" ? <section className="mx-auto max-w-lg space-y-4 rounded-2xl border border-border-subtle bg-white p-6">
          <span className="grid size-11 place-items-center rounded-xl bg-[#eaf2ed] text-brand-primary"><UsersRound className="size-5" /></span>
          <div><h1 className="text-xl font-semibold">Join {event.name}</h1><p className="mt-1 text-sm text-text-secondary">{person.invitedBy} invited {person.name}.</p></div>
          <dl className="divide-y divide-border-subtle rounded-xl border border-border-subtle px-3">{eventAreas.filter(([area]) => person.access[area] && person.access[area] !== "none").map(([area]) => <div key={area} className="flex justify-between gap-3 py-2.5 text-sm"><dt>{areaName(area)}</dt><dd>{accessLevelNames[person.access[area]!]}</dd></div>)}</dl>
          <Button disabled={Boolean(event.cancelledAt)} onClick={() => save(current => acceptPartnerInvite(current, token))}>Accept invite</Button>
        </section> : <>
          <div className="flex justify-end"><Button size="sm" variant="outline" onClick={() => setLeave(true)}>Leave event</Button></div>
          <EventWorkspace key={person.id} id={event.id} partnerToken={token} />
        </>}
      {error && !leave && <p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{error}</p>}
      {leave && person && <ServiceDialog title="Leave this event?" description="Your open options will pause. You’ll keep a read-only copy of what you added." onClose={() => setLeave(false)}
        footer={<div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setLeave(false)}>Stay on event</Button><Button onClick={() => save(current => endPartnerAccess(current, person.id, `partner:${person.id}`))}>Leave event</Button></div>}>{error && <p role="alert" className="text-sm text-error">{error}</p>}</ServiceDialog>}
    </div>
  </main>;
}
