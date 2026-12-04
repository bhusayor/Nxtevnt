"use client";

import { useState } from "react";
import { Flag, ShareNetwork } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { availableGateData, operateControlGate, type GateAction } from "@/lib/control-room-gate";
import { controlGatePost, controlPostPoint, controlRoomLive, controlStatusNames, eventControlRoom, handleControlHelp } from "@/lib/event-control-room";
import type { PlannerEvent } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";
import type { ServiceSave } from "../guest-services/service-option-dialog";
import { ControlActivityFeed, ControlLiveDetails, controlInitials } from "./control-activity";
import { ControlGate, ControlGateTile } from "./control-gate";
import { controlTones } from "./crew-board";

export function ControlLiveBoard({ event, operator, save, status = "live", onSetup, onPreview, onPause, onResume, onEnd }: {
  event: PlannerEvent;
  operator: string;
  save: ServiceSave;
  status: "live" | "paused" | "expired";
  onSetup: () => void;
  onPreview: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
}) {
  const [gateOpen, setGateOpen] = useState(false);
  const [shareNotice, setShareNotice] = useState("");
  const room = eventControlRoom(event);
  const zone = event.timeZone || "Africa/Lagos";
  const live = status === "live";
  const gate = controlGatePost(room), gateData = availableGateData(event);
  const showGate = live && gateOpen && gate && gateData;
  const posts = room.areas.filter(post => post.shown !== false);
  const requests = posts.filter(post => post.status === "help-now");
  const crewPath = `/crew/${room.token}`;

  function runGate(action: GateAction) {
    return save(current => {
      if (!controlRoomLive(eventControlRoom(current))) throw Error("Resume the crew link before checking in guests here.");
      return operateControlGate(current, { planner: operator }, action);
    });
  }
  async function share() {
    try {
      await navigator.clipboard.writeText(new URL(crewPath, window.location.origin).href);
      setShareNotice("Crew link copied.");
    } catch {
      setShareNotice("Couldn’t copy the link. Use Copy link in the crew link settings.");
    }
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(230px,0.36fr)]">
      <div className="min-w-0 space-y-3">
        <ControlLiveDetails room={room} zone={zone} status={status} actions={<>
          {live ? <Button type="button" size="sm" variant="outline" disabled={!room.token} leadingIcon={<ShareNetwork className="size-4" />} onClick={() => void share()}>Share</Button>
            : <Button type="button" size="sm" onClick={status === "paused" ? onResume : onSetup}>{status === "paused" ? "Resume link" : "Update link settings"}</Button>}
          <ActionMenu label="Live board options" items={[
            { label: "Edit posts", onSelect: onSetup },
            { label: "Preview — what your crew sees", onSelect: onPreview },
            ...(live ? [{ label: "Pause link", onSelect: onPause }] : []),
            { label: "End the day", destructive: true, onSelect: onEnd },
          ]} />
        </>} />
        {status === "paused" && <p className="rounded-xl border border-[#efd590] bg-[#fff9e9] px-4 py-3 text-sm text-text-primary">The crew board is paused. Resume it when you’re ready to let the crew back in.</p>}
        {status === "expired" && <p className="rounded-xl border border-border-subtle bg-white px-4 py-3 text-sm text-text-secondary">The crew link reached its stop time. Update the link settings to reopen it, or end the day to see the review.</p>}
        {live && shareNotice && <p role="status" className="text-xs text-text-secondary">{shareNotice}</p>}
        {showGate ? <ControlGate eventId={event.id} post={gate} gate={{ data: gateData, run: runGate }} onBack={() => setGateOpen(false)} /> : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {live && gate && gateData && <ControlGateTile post={gate} data={gateData} onOpen={() => setGateOpen(true)} className="sm:col-span-2" />}
            {posts.filter(post => !live || !gateData || post.id !== gate?.id).map(post => {
              const point = controlPostPoint(room, post);
              return (
                <article key={post.id} className={cn("flex min-h-24 flex-col justify-center gap-2 rounded-xl border p-3.5 sm:p-4", controlTones[post.status || "waiting"])}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="min-w-0 break-words text-sm font-semibold">{post.title}</h3>
                    {point.name && <span title={point.name} aria-label={point.name} className="grid size-7 shrink-0 place-items-center rounded-full bg-white/75 text-[10px] font-semibold text-text-primary">{controlInitials(point.name)}</span>}
                  </div>
                  <p className="text-xs">{post.status ? controlStatusNames[post.status] : "Awaiting check"}</p>
                </article>
              );
            })}
          </div>
        )}
        {live && requests.map(post => (
          <section key={post.id} aria-label={`Help now for ${post.title}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#edacac] bg-error-soft px-3.5 py-3 sm:px-4">
            <div className="flex min-w-0 items-start gap-2">
              <Flag className="mt-0.5 size-4 shrink-0 text-error" />
              <div>
                <p className="break-words text-sm font-semibold text-error">{post.title} needs help</p>
                <p className="mt-0.5 break-words text-xs text-text-secondary">{post.helpOwner ? `${post.helpOwner} is on it.` : "Waiting for someone to take it."}</p>
              </div>
            </div>
            <Button type="button" size="sm" variant={post.helpOwner ? "outline" : "primary"} onClick={() => save(current => handleControlHelp(current, post.id, operator, post.helpOwner ? "resolve" : "claim"))}>{post.helpOwner ? "Mark resolved" : "Take it"}</Button>
          </section>
        ))}
      </div>
      <ControlActivityFeed room={room} gate={gateData} zone={zone} live={live} />
    </div>
  );
}
