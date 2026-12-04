"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, ArrowUpRight, Link2 } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { controlDayActive, controlRoomLive, eventControlRoom, saveControlLink, shareControlRoom } from "@/lib/event-control-room";
import { generateControlPasscode, hashControlPasscode } from "@/lib/control-room-access";
import { guestScheduledInstant, zonedGuestDateTime } from "@/lib/guest-message-scheduling";
import type { PlannerEvent } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";
import type { ServiceSave } from "../guest-services/service-option-dialog";

export function controlDefaultStop(event: PlannerEvent) {
  const day = new Date(`${event.date}T12:00:00Z`);
  if (!Number.isFinite(day.getTime())) return "";
  day.setUTCDate(day.getUTCDate() + 1);
  return `${day.toISOString().slice(0, 10)}T00:00`;
}
export function ControlLinkPanel({ event, save, disabled, onGoLive, onPause }: { event: PlannerEvent; save: ServiceSave; disabled: boolean; onGoLive?: () => void; onPause?: () => void }) {
  const room = eventControlRoom(event), zone = event.timeZone || "Africa/Lagos";
  const activeDay = controlDayActive(room);
  const [mode, setMode] = useState(room.accessMode || "public");
  const [stop, setStop] = useState(() => {
    const now = new Date();
    if (room.dayReview && !activeDay && (!room.stopsAt || Date.parse(room.stopsAt) <= now.getTime())) {
      return controlDefaultStop({ ...event, date: zonedGuestDateTime(now.toISOString(), zone).slice(0, 10) });
    }
    return room.stopsAt ? zonedGuestDateTime(room.stopsAt, zone) : controlDefaultStop(event);
  });
  const [passcode, setPasscode] = useState(""), [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const [now, setNow] = useState(0);
  useEffect(() => { const tick = () => setNow(Date.now()); tick(); const timer = setInterval(tick, 15000); return () => clearInterval(timer); }, []);
  const live = controlRoomLive(room, now || undefined), expired = Boolean(activeDay && room.stopsAt && now && Date.parse(room.stopsAt) <= now);
  const shownToken = activeDay ? room.token : "";
  async function activate(rotate = false) {
    setBusy(true); setError(""); setNotice("");
    try {
      if (!stop) throw Error("Choose when the crew link stops.");
      const stopsAt = guestScheduledInstant(stop, zone);
      const salt = passcode ? crypto.randomUUID() : room.passcodeSalt;
      const hash = mode === "passcode" && passcode ? await hashControlPasscode(passcode, salt!) : room.passcodeHash;
      const settings = { accessMode: mode, stopsAt, passcodeHash: hash, passcodeSalt: salt };
      // Validate before writing; the mutation rechecks current event state as well.
      shareControlRoom(saveControlLink(event, settings), true, rotate);
      if (!save(current => shareControlRoom(saveControlLink(current, settings), true, rotate))) throw Error("Could not save the link settings. Try again.");
      if (!live) onGoLive?.();
      if (mode === "public") setPasscode(""); setNotice(rotate ? "New link created. The old link is closed." : live ? "Link settings saved." : "Your crew board is live.");
    } catch (problem) { setError(problem instanceof Error ? problem.message : "Could not go live."); }
    finally { setBusy(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(`${window.location.origin}/crew/${room.token}`); setNotice("Crew link copied."); }
    catch { setError("Could not copy the link. Open the crew board and copy its address."); }
  }
  return <section className="rounded-xl border border-border-subtle bg-white p-4"><form className="space-y-3" onSubmit={async e => { e.preventDefault(); await activate(); }}><fieldset disabled={disabled || busy} className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><h3 className="text-sm font-semibold">Crew link</h3><span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", live ? "bg-success-soft text-success" : "bg-background-subtle text-text-tertiary")}>{live ? "Live" : expired ? "Expired" : room.pausedAt ? "Paused" : "Not live yet"}</span></div>
      <div className="flex flex-wrap items-center gap-2"><div className="flex gap-0.5 rounded-lg border border-border-subtle bg-[#f7f8f7] p-0.5" aria-label="Crew link access">{(["public", "passcode"] as const).map(value => <button key={value} type="button" aria-pressed={mode === value} onClick={() => { setMode(value); setError(""); setNotice(""); }} className={cn("rounded-md px-3 py-1.5 text-xs font-medium transition", mode === value ? "bg-brand-primary text-white shadow-sm" : "text-text-secondary")}>{value === "public" ? "Public" : "Passcode"}</button>)}</div>
      {mode === "passcode" && <><div className="w-28"><Input aria-label="Crew passcode" type="text" minLength={6} maxLength={100} autoComplete="off" spellCheck={false} value={passcode} placeholder={room.passcodeHash ? "Unchanged" : "6+ characters"} onChange={e => setPasscode(e.target.value)} className="h-8 text-center font-mono text-xs tracking-wide" /></div><Button size="sm" variant="outline" type="button" onClick={() => { setPasscode(generateControlPasscode()); setError(""); setNotice(""); }}>Generate</Button></>}
      </div>
    </div>
    <p className="truncate rounded-lg bg-[#f7f9f7] px-3 py-2 font-mono text-[11px] text-text-tertiary" title={shownToken ? `${typeof window === "undefined" ? "" : window.location.origin}/crew/${shownToken}` : undefined}>{shownToken ? `${typeof window === "undefined" ? "" : window.location.origin}/crew/${shownToken}` : "Your crew link will appear here"}</p>
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2"><span className="text-[10px] font-semibold uppercase tracking-wide text-text-tertiary">Link stops</span><div className="w-[145px]"><Input aria-label="Link stop date" type="date" required className="h-8 px-2 text-xs" value={stop.split("T")[0]} onChange={e => setStop(`${e.target.value}T${stop.split("T")[1] || "00:00"}`)} /></div><div className="w-[100px]"><Input aria-label="Link stop time" type="time" required className="h-8 px-2 text-xs" value={stop.split("T")[1] || "00:00"} onChange={e => setStop(`${stop.split("T")[0]}T${e.target.value}`)} /></div><Button size="sm" type="submit" loading={busy} leadingIcon={<Link2 className="size-3.5" />}>{live ? "Save link settings" : activeDay ? "Resume link" : "Go live"}</Button></div>
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[10px] leading-4 text-text-tertiary">{mode === "passcode" ? "Share the passcode separately." : "Anyone with the link can join. No account needed."}<span className="ml-1">{zone} · midnight after the event by default.</span></p>{live && <div className="flex flex-wrap items-center gap-1"><Button size="xs" type="button" variant="ghost" leadingIcon={<Copy className="size-3" />} onClick={() => void copy()}>Copy link</Button><Link href={`/crew/${room.token}`} target="_blank" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-brand-primary"><ArrowUpRight className="size-3" />Open board</Link><Button size="xs" type="button" variant="ghost" onClick={() => void activate(true)}>Replace link</Button>{onPause && <Button size="xs" type="button" variant="ghost" onClick={onPause}>Pause link</Button>}</div>}</div>
  </fieldset></form>{error && <p role="alert" className="mt-2 text-xs text-error">{error}</p>}{notice && <p role="status" className="mt-2 text-xs text-success">{notice}</p>}</section>;
}
