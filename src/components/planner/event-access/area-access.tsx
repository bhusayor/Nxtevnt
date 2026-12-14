"use client";

import { useEffect, useState } from "react";
import { Eye, ShieldCheck, UsersRound } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { accessName, accessRequestFor, areaName, getAreaAccess, requestAreaAccess, type EventActor, type EventArea } from "@/lib/event-access";
import { getPlannerEventById, updatePlannerEvent, type PlannerEvent } from "@/lib/planner-events";
import { usePlannerTeam } from "@/lib/planner-team";
import { approvePrototypeAreaRequest, prototypeApprovalAt } from "@/lib/prototype-area-approval";

export function AskForAreaAccess({ event, area, actor = "planner" }: { event: PlannerEvent; area: EventArea; actor?: EventActor }) {
  const [error, setError] = useState("");
  const owner = usePlannerTeam().find(person => person.isOwner)?.name ?? "Planner";
  const request = accessRequestFor(event, actor, area);
  const approvalAt = prototypeApprovalAt(event, request);
  const eventId = event.id;
  useEffect(() => {
    if (!request || approvalAt === null) return;
    const timer = window.setTimeout(() => {
      try { updatePlannerEvent(eventId, current => approvePrototypeAreaRequest(current, request)); }
      catch { setError("Couldn’t update access. Reopen this tab to try again."); }
    }, Math.max(0, approvalAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [eventId, request, approvalAt]);
  if (event.cancelledAt || getAreaAccess(event, actor, area) !== "view") return null;
  return <div className="flex flex-wrap items-center gap-2">
    {request?.status === "pending" ? <span role="status" className="rounded-lg bg-[#fff6df] px-3 py-2 text-xs font-semibold text-[#805a21]">Request pending</span>
      : <Button type="button" size="sm" variant="outline" onClick={() => {
          try {
            if (!getPlannerEventById(event.id)) throw Error("This event is unavailable.");
            updatePlannerEvent(event.id, current => requestAreaAccess(current, actor, area, actor === "planner" ? owner : accessName(current, actor)));
            setError("");
          } catch (problem) {
            setError(problem instanceof Error ? problem.message : "Couldn’t request access.");
          }
        }}>{request?.status === "declined" ? "Request again" : "Request access"}</Button>}
    {request?.status === "declined" && <span className="text-xs text-text-secondary">The client declined the last request.</span>}
    {error && <p role="alert" className="text-xs text-error">{error}</p>}
  </div>;
}

export function AreaAccessCard({ event, area, actor = "planner" }: { event: PlannerEvent; area: EventArea; actor?: EventActor }) {
  const level = getAreaAccess(event, actor, area);
  if (level === "none") return null;
  return <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#dce7df] bg-[#f6f9f6] px-4 py-3.5 sm:px-5">
    <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#e0e8e1] bg-white text-brand-primary">{level === "full" ? <ShieldCheck className="size-5" /> : <Eye className="size-5" />}</span>
    <div className="min-w-0 flex-1">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">{actor === "client" ? "You manage access" : areaName(area) + " access"}
        <span role="status" className="rounded-full border border-[#d9e6dc] bg-white px-2 py-0.5 text-[11px] text-brand-primary">{level === "full" ? "View and edit" : "View only"}</span>
      </p>
      <p className="mt-1 text-xs leading-5 text-text-secondary">{actor === "client" ? "You decide who can view or edit this area." : level === "full" ? "Your changes are shared with the client." : "The client can give you editing access."}</p>
    </div>
    <AskForAreaAccess event={event} area={area} actor={actor} />
  </section>;
}

export function InviteAreaPartner({ onInvite }: { onInvite?: () => void }) {
  return onInvite ? <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-white px-4 py-3.5">
    <p className="flex items-center gap-2 text-sm font-medium"><UsersRound className="size-4 text-brand-primary" />Invite a partner to help manage this</p>
    <Button type="button" size="sm" variant="outline" onClick={onInvite}>Invite a partner</Button>
  </section> : null;
}
