"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Check, Copy, ShieldCheck, UsersRound } from "@/components/ui/icons";
import {
  accessLevelNames, accessValues, areaName, decideAreaAccess, editPartnerAccess, endPartnerAccess, eventAccess,
  eventAreaAvailable, getAreaAccess, guestAreas, inviteEventPartner, partnerAccessSummary, planningAreas, setPlannerAreaAccess, setStaffAccess,
  type AccessLevel, type AreaAccess, type EventArea, type EventPartner,
} from "@/lib/event-access";
import { getPlannerEventById, updatePlannerEvent, type PlannerEvent } from "@/lib/planner-events";
import { usePlannerTeam } from "@/lib/planner-team";
import { cn } from "@/lib/utils/cn";
import { ServiceDialog } from "../guest-services/service-ui";
import { AccessGrants } from "./access-grants";
import { PartnerInviteDialog } from "./partner-invite-dialog";

const partnerPath = (person: EventPartner) => `/partner/${person.token}`;
const statusText = { waiting: "Waiting", active: "Joined", cancelled: "Invite cancelled", ended: "Access ended" };

function PermissionPill({ value }: { value: AccessLevel }) {
  return <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium", value === "full" ? "bg-[#e7f2ea] text-brand-primary" : value === "view" ? "bg-[#edf2fa] text-[#385575]" : "text-text-tertiary")}>{accessLevelNames[value]}</span>;
}

export function PeopleOnEvent({ event, actor, initialArea, onClose }: {
  event: PlannerEvent; actor: "planner" | "client"; initialArea?: EventArea; onClose?: () => void;
}) {
  const [screen, setScreen] = useState<"people" | "invite">(initialArea ? "invite" : "people");
  const [view, setView] = useState<"people" | "matrix">("people");
  const [editing, setEditing] = useState<EventPartner>();
  const [removal, setRemoval] = useState<EventPartner>();
  const [staffEdit, setStaffEdit] = useState<{ id: string; name: string; access: AreaAccess }>();
  const [share, setShare] = useState<EventPartner>();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const team = usePlannerTeam();
  const owner = team.find(person => person.isOwner)?.name ?? "Planner";
  const client = event.clientName || "Event client";
  const access = eventAccess(event);
  const partners = access.partners.filter(person => person.status !== "cancelled");
  const pending = access.requests.filter(request => request.status === "pending");
  const roster = [
    { id: "client", name: client, kind: "Client", level: (area: EventArea) => getAreaAccess(event, "client", area) },
    { id: "planner", name: owner, kind: "Event planner", level: (area: EventArea) => getAreaAccess(event, "planner", area) },
    ...partners.filter(person => person.status !== "ended").map(person => ({
      id: person.id, name: person.name, kind: statusText[person.status],
      level: (area: EventArea) => person.access[area] ?? "none",
    })),
    ...team.filter(member => !member.isOwner).map(member => ({
      id: member.id, name: member.name, kind: "Planner’s team",
      level: (area: EventArea) => getAreaAccess(event, `staff:${member.id}`, area),
    })),
  ];

  function save(recipe: (current: PlannerEvent) => PlannerEvent) {
    if (!getPlannerEventById(event.id)) throw Error("This event is unavailable.");
    updatePlannerEvent(event.id, recipe);
  }
  function apply(recipe: (current: PlannerEvent) => PlannerEvent) {
    try { save(recipe); setError(""); return true; }
    catch (problem) { setError(problem instanceof Error ? problem.message : "Couldn’t save access."); return false; }
  }
  function showPeople() {
    setEditing(undefined);
    setScreen("people");
    setError("");
  }

  function accessDialog() {
    if (screen === "invite") return <PartnerInviteDialog event={event} actor={actor} preselected={initialArea} existing={editing} onClose={showPeople} onSave={(profile, grants, role) => {
      try {
        let invited: EventPartner | undefined;
        save(current => {
          if (editing) return editPartnerAccess(current, editing.id, grants, actor);
          const next = inviteEventPartner(current, profile, grants, actor, actor === "client" ? client : owner, role);
          invited = eventAccess(next).partners[0];
          return next;
        });
        showPeople();
        setCopied(false);
        setShare(invited);
      } catch (problem) { return problem instanceof Error ? problem.message : "Couldn’t save the invite."; }
    }} />;

    if (removal) return <ServiceDialog title={removal.status === "waiting" ? "Cancel invitation?" : "Remove access?"}
      description={removal.status === "waiting" ? `${removal.name} will no longer be able to join with this link.` : `${removal.name}’s options stay on the event and pause until you or the planner reopens them.`}
      onClose={() => { setRemoval(undefined); setError(""); }} footer={<div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => { setRemoval(undefined); setError(""); }}>Keep access</Button>
        <Button onClick={() => { if (apply(current => endPartnerAccess(current, removal.id, actor))) setRemoval(undefined); }}>{removal.status === "waiting" ? "Cancel invitation" : "Remove access"}</Button>
      </div>}>{error && <p role="alert" className="text-sm text-error">{error}</p>}</ServiceDialog>;

    if (staffEdit) return <ServiceDialog title={`Access for ${staffEdit.name}`} onClose={() => setStaffEdit(undefined)}
      footer={<div className="flex justify-end"><Button onClick={() => { if (apply(current => setStaffAccess(current, staffEdit.id, staffEdit.access))) setStaffEdit(undefined); }}>Save access</Button></div>}>
      <AccessGrants event={event} actor="client" value={staffEdit.access} onChange={access => setStaffEdit({ ...staffEdit, access })} />
      {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
    </ServiceDialog>;

    if (share) return <ServiceDialog title={`Invite link for ${share.name}`} description="This invite stays waiting until they accept it." onClose={() => setShare(undefined)}
      footer={<div className="flex flex-wrap justify-end gap-2">
        <Link className="inline-flex items-center rounded-lg border border-border-default px-3 text-sm font-semibold text-brand-primary" href={partnerPath(share)} target="_blank">Open invite preview</Link>
        <Button leadingIcon={copied ? <Check className="size-4" /> : <Copy className="size-4" />} onClick={async () => {
          try { await navigator.clipboard.writeText(new URL(partnerPath(share), window.location.origin).href); setCopied(true); }
          catch { document.querySelector<HTMLInputElement>("#event-invitation-link")?.select(); }
        }}>{copied ? "Copied" : "Copy invite link"}</Button>
      </div>}>
      <input id="event-invitation-link" className="w-full rounded-lg border border-border-default p-3 text-sm" readOnly aria-label="Invite link" value={new URL(partnerPath(share), window.location.origin).href} />
      <p className="mt-3 text-xs text-text-secondary">The client can see the invite in People & access. This preview uses the same browser’s event data.</p>
    </ServiceDialog>;
    return null;
  }
  const dialog = accessDialog();
  if (dialog && onClose) return dialog;

  const title = "People on this event";
  const description = `${client} can change or remove access at any time.`;
  const content = <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex rounded-xl border border-border-subtle bg-background-subtle p-1" aria-label="People and access views">
        {(["people", "matrix"] as const).map(key => <button type="button" key={key} aria-pressed={view === key} onClick={() => setView(key)} className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", view === key ? "bg-white text-brand-primary shadow-sm" : "text-text-secondary")}>{key === "people" ? "People" : "Access by area"}</button>)}
      </div>
      <Button size="sm" disabled={Boolean(event.cancelledAt)} leadingIcon={<UsersRound className="size-4" />} onClick={() => setScreen("invite")}>Invite a partner</Button>
    </div>
    {view === "matrix" && <p className="text-sm text-text-secondary">Waiting partners can use their listed permissions once they join.</p>}
    {error && <p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{error}</p>}
    {view === "people" ? <>
      {pending.length > 0 && <section className="rounded-xl border border-[#eed9a2] bg-[#fffbf0] p-4">
        <h3 className="text-sm font-semibold">Access requests</h3>
        <ul className="mt-2 divide-y divide-[#f2e5c4]">{pending.map(request => <li key={`${request.actor}:${request.area}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
          <p className="text-sm"><strong>{request.name}</strong> asked for full access to {areaName(request.area)}.</p>
          {actor === "client" ? <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => apply(current => decideAreaAccess(current, request, false))}>Decline</Button>
            <Button size="sm" onClick={() => apply(current => decideAreaAccess(current, request, true))}>Approve</Button>
          </div> : <span className="text-xs font-medium text-[#876022]">Waiting for the client</span>}
        </li>)}</ul>
      </section>}
      <section className="overflow-hidden rounded-xl border border-border-subtle">
        {[{ name: client, detail: "Client · Controls event access", icon: ShieldCheck }, { name: owner, detail: "Planner · Created the event", icon: UsersRound }].map((person, index) => <div key={index} className="flex items-center gap-3 border-b border-border-subtle px-4 py-3 last:border-0">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#eaf2ed] text-brand-primary"><person.icon className="size-4" /></span><div><p className="text-sm font-semibold">{person.name}</p><p className="text-xs text-text-secondary">{person.detail}</p></div>
        </div>)}
      </section>
      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Partners & client collaborators</h3>
        {!partners.length && <p className="rounded-xl border border-dashed border-border-subtle p-4 text-sm text-text-secondary">No partners or collaborators have been invited.</p>}
        {partners.map(person => {
          const canEdit = actor === "client" || person.status === "waiting" && person.from === "planner";
          return <article key={person.id} className="space-y-2 rounded-xl border border-border-subtle px-4 py-3">
            <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-semibold">{person.name}</span><span className={cn("rounded-full px-2.5 py-0.5 text-xs", person.status === "waiting" ? "bg-[#fff4d9] text-[#835c23]" : "bg-background-subtle text-text-secondary")}>{statusText[person.status]}</span></div>
            <p className="text-xs text-text-secondary">{person.business} · {person.role === "partner" ? "Partner" : "Client collaborator"} · Invited by {person.invitedBy}</p>
            {person.status !== "ended" && <p className="text-sm font-medium text-brand-primary">{partnerAccessSummary(person.access)}</p>}
            <div className="flex flex-wrap items-center gap-2">
              {canEdit && person.status !== "ended" && <Button size="sm" variant="outline" onClick={() => { setEditing(person); setScreen("invite"); }}>Edit access</Button>}
              {canEdit && person.status === "waiting" && <Button size="sm" variant="ghost" onClick={() => { setCopied(false); setShare(person); }}>Copy invite link</Button>}
              {canEdit && person.status !== "ended" && <Button size="sm" variant="ghost" className="text-error" onClick={() => setRemoval(person)}>{person.status === "waiting" ? "Cancel invite" : "Remove access"}</Button>}
              {person.status !== "waiting" && <Link href={partnerPath(person)} target="_blank" className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-primary hover:underline">{person.status === "ended" ? "Preview archived view" : "Preview partner workspace"}</Link>}
            </div>
          </article>;
        })}
      </section>
      {team.some(person => !person.isOwner) && <section className="space-y-2"><h3 className="text-sm font-semibold">Planner’s team</h3>
        <ul className="divide-y divide-border-subtle rounded-xl border border-border-subtle">{team.filter(person => !person.isOwner).map(person => <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm" key={person.id}>
          {person.name}{actor === "client" && <Button size="sm" variant="ghost" onClick={() => setStaffEdit({ id: person.id, name: person.name, access: access.staff?.[person.id] ?? {} })}>Edit access</Button>}
        </li>)}</ul>
      </section>}
    </> : <div className="overflow-auto rounded-xl border border-border-subtle" tabIndex={0} aria-label="Access matrix">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="bg-[#f4f7f4]"><tr><th scope="col" className="sticky left-0 bg-[#f4f7f4] px-4 py-3">Area</th>{roster.map(person => <th scope="col" className="min-w-36 px-3 py-3" key={person.id}>{person.name}<span className="block text-xs font-normal text-text-secondary">{person.kind}</span></th>)}</tr></thead>
        {[{ title: "Guest areas", rows: guestAreas }, { title: "Planning areas", rows: planningAreas }].map(group => <tbody key={group.title} className="divide-y divide-border-subtle">
          <tr><th className="bg-background-subtle px-4 py-2 text-xs uppercase tracking-wide text-text-secondary" colSpan={roster.length + 1}>{group.title}</th></tr>
          {group.rows.map(([area, label]) => <tr key={area}>
            <th scope="row" className="sticky left-0 z-[1] whitespace-nowrap bg-white px-4 py-3 text-xs font-semibold">{label}</th>
            {roster.map(person => <td key={person.id} className="px-3 py-2.5">{person.id === "planner" && actor === "client" && eventAreaAvailable(event, area)
              ? <Select ariaLabel={`Planner access to ${label}`} value={person.level(area)} onValueChange={level => apply(current => setPlannerAreaAccess(current, area, level as AccessLevel))} options={accessValues.map(value => ({ value, label: accessLevelNames[value] }))} />
              : <PermissionPill value={person.level(area)} />}</td>)}
          </tr>)}
        </tbody>)}
      </table>
      {actor === "client" && <p className="border-t border-border-subtle px-4 py-2.5 text-xs text-text-secondary">Change the event planner’s access here. Edit a partner from the People list.</p>}
    </div>}
  </div>;

  if (onClose) return <ServiceDialog wide title={title} description={description} onClose={onClose} contentClassName="max-w-5xl" bodyClassName="p-4 sm:p-6">{content}</ServiceDialog>;

  return <section className="space-y-5 rounded-2xl border border-border-subtle bg-white p-4 sm:p-6" aria-label="People & access">
    <header><h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2><p className="mt-1 text-sm text-text-secondary">{description}</p></header>
    {content}
    {dialog}
  </section>;
}
