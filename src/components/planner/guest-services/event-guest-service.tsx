"use client";

import { useState } from "react";
import Link from "next/link";
import { Copy, Eye, Plus, UsersRound } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { formatShortEventDate, getPlannerEventById, updatePlannerEvent, type PlannerEvent } from "@/lib/planner-events";
import { getAreaAccess } from "@/lib/event-access";
import { guestServicePath, publicServiceOptionOpen, serviceNames, servicePaid, serviceStatuses, serviceStatusLabel, serviceSummary, type GuestServiceKind, type GuestServiceOption, type ServiceActor } from "@/lib/guest-services";
import { cn } from "@/lib/utils/cn";
import { AreaAccessCard, InviteAreaPartner } from "../event-access/area-access";
import { PeopleOnEvent } from "../event-access/people-on-event";
import { ServiceOptionDialog } from "./service-option-dialog";
import { ServiceRequestDialog } from "./service-request-dialog";
import { ServiceRequestDetails } from "./service-request-details";
import { ServiceOptionCard } from "./service-option-card";
import { ConciergePartner } from "./concierge-partner";
import { ServiceDialog, ServiceMetric, ServiceMoney, ServiceStatus, serviceIcons, serviceTones } from "./service-ui";

export function EventGuestService({ event, kind, actor = "planner", onInvite }: {
  event: PlannerEvent; kind: GuestServiceKind; actor?: ServiceActor; onInvite?: () => void;
}) {
  const level = getAreaAccess(event, actor, kind);
  if (level === "none") return null;
  return <ClientGuestServiceManager key={`${event.id}:${kind}:${actor}:${level}`} event={event} kind={kind} actor={actor} onInvite={onInvite} />;
}

export function ClientGuestServiceManager({ event, kind, actor, onInvite }: {
  event: PlannerEvent; kind: GuestServiceKind; actor: ServiceActor; onInvite?: () => void;
}) {
  const [tab, setTab] = useState<"options" | "requests">("options");
  const [editing, setEditing] = useState<GuestServiceOption | null | undefined>();
  const [viewing, setViewing] = useState<string>();
  const [requesting, setRequesting] = useState<string>();
  const [detail, setDetail] = useState<string>();
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [inviting, setInviting] = useState(false);
  const summary = serviceSummary([event], kind);
  const { options, requests } = summary;
  const Icon = serviceIcons[kind];
  const editingOption = options.find(option => option.id === viewing);
  const requestedOption = options.find(option => option.id === requesting);
  const request = requests.find(item => item.id === detail);
  const visibleRequests = requests.filter(item => (status === "all" || item.status === status) &&
    `${item.name} ${item.optionTitle}`.toLowerCase().includes(search.trim().toLowerCase()));
  const canEdit = getAreaAccess(event, actor, kind) === "full" && !event.cancelledAt;
  const requestLabel = kind === "aso-ebi" ? "Orders" : kind === "accommodation" ? "Room requests" : "Requests";
  const guestLink = guestServicePath(event.id, kind);
  const publicOptions = event.cancelledAt ? [] : options.filter(option => publicServiceOptionOpen(option));
  const hasPublicOptions = publicOptions.length > 0;
  const roomRequestsOpen = kind === "accommodation" && publicOptions.some(option => option.mode === "managed");
  function save(recipe: (event: PlannerEvent) => PlannerEvent) {
    try {
      if (!getPlannerEventById(event.id)) throw Error("This event is no longer available.");
      updatePlannerEvent(event.id, recipe);
      setError("");
      return true;
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Couldn’t save this change.");
      return false;
    }
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(new URL(guestLink, window.location.origin).href); setNotice("Guest link copied."); }
    catch { setError("Open the guest page to copy the link."); }
  }

  const guestActions = hasPublicOptions && <div className="flex flex-wrap gap-2">
    <Button size="sm" variant="outline" leadingIcon={<Copy className="size-4" />} onClick={() => void copyLink()}>Copy guest link</Button>
    <Link href={guestLink} target="_blank" className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-border-default bg-white px-3 text-xs font-semibold"><Eye className="size-4" />Open guest page</Link>
  </div>;

  return <div className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", serviceTones[kind])}><Icon className="size-5" /></span>
        <div><h2 className="text-2xl font-semibold tracking-tight">{serviceNames[kind]}</h2><p className="mt-1 text-sm text-text-secondary">{kind === "accommodation" ? "Hotels, room allocations and guest requests." : kind === "aso-ebi" ? "Fabric options, orders and collection." : "Travel options and requests for help."}</p></div>
      </div>
      <div className="flex flex-wrap gap-2">
        {!roomRequestsOpen && guestActions}
        {canEdit && <Button size="sm" leadingIcon={<Plus className="size-4" />} onClick={() => setEditing(null)}>Add option</Button>}
      </div>
    </header>
    <AreaAccessCard event={event} area={kind} actor={actor} />
    {roomRequestsOpen && <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce7df] bg-white px-4 py-3">
      <div><h3 className="text-sm font-semibold">Room requests are open</h3><p className="mt-1 text-xs text-text-secondary">Guests can request rooms on the guest website. Their requests appear here.</p></div>
      {guestActions}
    </section>}
    {kind === "visa-travel" && <p className="rounded-xl border border-[#e2dced] bg-[#f8f5fd] px-4 py-3 text-sm text-[#6e5b84]">NXTEVNT never stores passports or identity documents.</p>}
    {(notice || error) && <p role={error ? "alert" : "status"} className={cn("rounded-lg px-4 py-3 text-sm", error ? "bg-error-soft text-error" : "bg-success-soft text-success")}>{error || notice}</p>}
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <ServiceMetric kind={kind} label={requestLabel} value={summary.total} detail={kind === "accommodation" ? `${summary.statuses.Confirmed || 0} confirmed · ${summary.awaiting} booked · ${summary.statuses.Requested || 0} requested` : `${options.length} options`} />
      <ServiceMetric kind={kind} label={kind === "visa-travel" ? "Awaiting action" : "Awaiting confirmation"} value={summary.awaiting} />
      <ServiceMetric kind={kind} label={kind === "accommodation" ? "Rooms held" : "Collected"} value={kind === "accommodation" ? summary.held : <ServiceMoney amounts={summary.collected} />} detail={kind === "accommodation" ? summary.allocated === undefined ? `${summary.requested} rooms requested` : `Of ${summary.allocated} allocated rooms` : undefined} />
      <ServiceMetric kind={kind} label="Nearest cutoff" value={summary.cutoff ? formatShortEventDate(summary.cutoff) : "—"} />
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div role="tablist" aria-label={`${serviceNames[kind]} views`} className="inline-flex rounded-xl border border-border-subtle bg-white p-1">
        {(["options", "requests"] as const).map(value => <button type="button" key={value} role="tab" aria-selected={tab === value} onClick={() => setTab(value)} className={cn("min-h-9 rounded-lg px-3 text-sm font-medium", tab === value ? "bg-[#e7f0e9] text-brand-primary" : "text-text-secondary")}>
          {value === "options" ? "Options" : requestLabel}<span className="ml-1.5 text-xs tabular-nums opacity-70">{value === "options" ? options.length : requests.length}</span>
        </button>)}
      </div>
      {tab === "requests" && <div className="flex flex-wrap items-center gap-2">
        <div className="w-44"><Input aria-label="Search requests" placeholder="Find a guest or option" value={search} onChange={e => setSearch(e.target.value)} className="min-w-0" /></div>
        <div className="w-36"><Select ariaLabel="Filter requests by status" value={status} onValueChange={setStatus} options={[{ value: "all", label: "All statuses" }, ...serviceStatuses[kind].map(value => ({ value, label: serviceStatusLabel(value) }))]} /></div>
        {canEdit && <Button size="sm" disabled={!options.length} leadingIcon={<Plus className="size-4" />} onClick={() => setRequesting(options[0]?.id)}>{kind === "aso-ebi" ? "Add order" : "Add request"}</Button>}
      </div>}
    </div>
    {tab === "options" ? options.length > 0 ? <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
      {options.map(option => <ServiceOptionCard key={option.id} event={event} option={option} workspace
        onEdit={canEdit ? () => setEditing(option) : undefined} onRequest={canEdit ? () => setRequesting(option.id) : undefined}
        onView={!canEdit ? () => setViewing(option.id) : undefined} />)}
    </div> : <section className="rounded-2xl border border-dashed border-border-default bg-white p-8 text-center">
      <Icon className="mx-auto size-7 text-brand-primary" /><h3 className="mt-3 font-semibold">No options yet</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-text-secondary">{canEdit ? "Add the first option to start tracking guest requests." : "Options and requests will appear here once they’re added to the event."}</p>
      {canEdit && <Button className="mt-4" size="sm" onClick={() => setEditing(null)}>Add first option</Button>}
    </section> : <div className="overflow-hidden rounded-2xl border border-border-subtle bg-white">
      {visibleRequests.length > 0 ? <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm">
        <thead className="bg-[#f4f8f5] text-xs text-text-secondary"><tr>{["Guest", "Option", kind === "accommodation" ? "Stay" : "Collected / value", "Status", "Proof", ""].map((label, index) => <th key={index} scope="col" className="px-4 py-3 font-medium">{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-border-subtle">{visibleRequests.map(item => <tr key={item.id} className="hover:bg-[#fbfcfb]">
          <th scope="row" className="px-4 py-3"><button type="button" onClick={() => setDetail(item.id)} className="text-left font-semibold hover:underline">{item.name}</button>
            <span className="mt-0.5 block text-xs font-normal text-text-tertiary">{item.source || "Guest website"}</span></th>
          <td className="px-4 py-3">{item.optionTitle}<span className="block text-xs text-text-secondary">{item.quantity} {item.roomTypeName || (kind === "accommodation" ? "rooms" : "requested")}</span></td>
          <td className="px-4 py-3 text-xs">{kind === "accommodation" ? [item.arrival, item.departure].filter(Boolean).map(date => formatShortEventDate(date)).join(" to ") || "—" : `${formatBudgetMoney(servicePaid(item), item.currency)} / ${formatBudgetMoney(item.quantity * item.unitPrice, item.currency)}`}</td>
          <td className="px-4 py-3"><ServiceStatus status={item.status} /></td>
          <td className="px-4 py-3 text-xs">{item.proof ? "Attached" : "—"}</td>
          <td className="px-4 py-3 text-right"><Button size="sm" variant="outline" onClick={() => setDetail(item.id)}>{canEdit ? "Review" : "View details"}</Button></td>
        </tr>)}</tbody>
      </table></div> : <div className="p-8 text-center"><UsersRound className="mx-auto size-7 text-text-tertiary" /><p className="mt-3 text-sm font-semibold">{requests.length ? "No requests match these filters" : kind === "aso-ebi" ? "No orders yet" : "No requests yet"}</p>
        <p className="mt-1 text-xs text-text-secondary">{!requests.length && canEdit ? options.length ? "Log an offline request here or share a published option with guests." : "Add an option before logging requests." : ""}</p>
      </div>}
    </div>}
    {kind !== "aso-ebi" && <ConciergePartner />}
    <InviteAreaPartner onInvite={event.cancelledAt ? undefined : actor === "client" ? () => setInviting(true) : onInvite} />
    {inviting && <PeopleOnEvent event={event} actor="client" initialArea={kind} onClose={() => setInviting(false)} />}
    {canEdit && editing !== undefined && <ServiceOptionDialog key={editing?.id || "new"} event={event} kind={kind} actor={actor} initial={editing ?? undefined} save={save} onClose={() => setEditing(undefined)} />}
    {canEdit && requestedOption && <ServiceRequestDialog event={event} option={requestedOption} options={options} actor={actor} save={save} onSaved={() => { setTab("requests"); setSearch(""); setStatus("all"); }} onClose={() => setRequesting(undefined)} />}
    {request && <ServiceRequestDetails key={request.id} event={event} request={request} actor={actor} save={save} readOnly={!canEdit} onClose={() => setDetail(undefined)} />}
    {editingOption && <ServiceDialog title="Option details" onClose={() => setViewing(undefined)}><ServiceOptionCard event={event} option={editingOption} workspace /></ServiceDialog>}
  </div>;
}
