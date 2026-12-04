import type { ReactNode } from "react";
import { Check } from "@/components/ui/icons";
import { controlRoomActivity } from "@/lib/control-room-gate";
import { controlCrewOnBoard, type EventControlRoomData } from "@/lib/event-control-room";
import type { GuestWorkspaceData } from "@/lib/event-guests";
import { cn } from "@/lib/utils/cn";

const formatTime = (at: string, zone: string) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zone });
const dateKey = (date: Date, zone: string) => date.toLocaleDateString("en-GB", { timeZone: zone });
export const controlInitials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();

export function ControlLiveDetails({ room, zone, actions, status = "live" }: { room: EventControlRoomData; zone: string; actions?: ReactNode; status?: "live" | "paused" | "expired" }) {
  const roster = room.crew.filter(person => controlCrewOnBoard(room, person));
  const joined = new Set(room.activity.flatMap(item => "kind" in item && item.kind === "joined" && (!room.startedAt || item.at >= room.startedAt) ? [item.crewId] : []));
  const people = roster.filter(person => joined.has(person.id));

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-white p-3 sm:px-4">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-2 text-xs text-text-secondary">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-1 font-semibold uppercase tracking-wide", status === "live" ? "bg-error-soft text-error" : "bg-background-subtle text-text-secondary")}><span className="size-1.5 rounded-full bg-current" />{status === "live" ? "Live" : status === "paused" ? "Paused" : "Link expired"}</span>
        {room.startedAt && <span>Since {formatTime(room.startedAt, zone)}</span>}
        {room.stopsAt && <span>Stops {new Date(room.stopsAt).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: zone })}</span>}
        <span>{status === "live" ? (people.length ? `${people.length} on the board` : "Waiting for crew to join") : `${people.length} joined today`}</span>
        {people.length > 0 && <span className="inline-flex -space-x-1" role="group" aria-label="Crew on the board">
          {people.slice(0, 5).map(person => <span key={person.id} title={person.name} aria-label={person.name} className="grid size-6 place-items-center rounded-full border border-white bg-[#e8f0ea] text-[9px] font-semibold text-brand-primary">{controlInitials(person.name)}</span>)}
          {people.length > 5 && <span title={people.slice(5).map(person => person.name).join(", ")} className="grid size-6 place-items-center rounded-full border border-white bg-[#e8f0ea] text-[9px] font-semibold text-brand-primary">+{people.length - 5}</span>}
        </span>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
    </div>
  );
}

export function ControlActivityFeed({ room, gate, zone, live }: { room: EventControlRoomData; gate?: GuestWorkspaceData; zone: string; live?: boolean }) {
  const entries = controlRoomActivity(room, gate);
  const today = live ? dateKey(new Date(), zone) : "";
  const handled = room.activity.filter(item => "status" in item && item.action === "help-resolved" && (!room.startedAt || item.at >= room.startedAt) && dateKey(new Date(item.at), zone) === today).length;
  const open = room.areas.filter(post => post.shown !== false && post.status === "help-now").length;

  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-border-subtle bg-white" aria-label="Happening now">
      <header className="px-3.5 pb-2 pt-3.5 sm:px-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <h3 className="text-sm font-semibold">Happening now</h3>
          {live && entries[0] && <p className="text-[10px] text-text-tertiary">Updated {formatTime(entries[0].at, zone)}</p>}
        </div>
        {live && <p className="mt-1 text-xs text-text-secondary">{handled} handled today · {open} open</p>}
      </header>
      {entries.length > 0 ? (
        <ol className="m-3.5 mt-1.5 sm:mx-4">
          {entries.map(entry => <li key={entry.id} className={cn("flex items-start gap-2.5 border-l-2 border-border-subtle px-2.5 py-1.5", entry.tone === "urgent" && "border-error")}>
            <time dateTime={entry.at} className="shrink-0 pt-0.5 text-[10px] font-medium tabular-nums text-text-tertiary">{formatTime(entry.at, zone)}</time>
            <div className="min-w-0">
              <p className={cn("break-words text-xs font-medium leading-5", entry.tone === "urgent" && "text-error")}>{entry.tone === "arrival" && <Check className="mr-1 inline size-3 text-success" />}{entry.text}</p>
              {entry.note && <p className="break-words text-[11px] text-text-secondary">{entry.note}</p>}
            </div>
          </li>)}
        </ol>
      ) : <p className="px-3.5 pb-4 pt-1 text-xs leading-5 text-text-secondary sm:px-4">Crew updates and guest check-ins will appear here.</p>}
    </section>
  );
}
