"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBrowserReady, usePlannerEvents, updatePlannerEvent } from "@/lib/planner-events";
import { controlRoomLive, eventControlRoom, reportControlStatus, type ControlStatus } from "@/lib/event-control-room";
import { hashControlPasscode } from "@/lib/control-room-access";
import { CrewBoard } from "./crew-board";
export function PublicCrewBoard({ token }: { token: string }) {
  const events = usePlannerEvents(), ready = useBrowserReady();
  const [crewId, setCrewId] = useState(""), [error, setError] = useState(""), [proof, setProof] = useState("");
  const [passcode, setPasscode] = useState(""), [busy, setBusy] = useState(false), [now, setNow] = useState(0);
  useEffect(() => { const tick = () => setNow(Date.now()); tick(); const timer = setInterval(tick, 15000); return () => clearInterval(timer); }, []);
  const event = events.find(event => event.tier === "premium" && event.stage !== "prospect" && !event.cancelledAt && event.controlRoom?.token === token && controlRoomLive(event.controlRoom, now || undefined));
  if (!ready) return <main className="min-h-dvh bg-[#f6f8f3]" aria-label="Loading crew board" />;
  if (!event) return <main className="flex min-h-dvh items-center justify-center bg-[#f5f8f1] p-6"><div className="max-w-sm rounded-2xl border border-[#dde5d8] bg-white p-7 text-center"><h1 className="text-xl font-semibold">Crew link unavailable</h1><p className="mt-3 text-sm leading-6 text-text-secondary">This link may have expired, been closed or been replaced. Ask the planner for a current link.</p><p className="mt-4 text-[11px] leading-5 text-text-tertiary">Prototype crew links open in the browser where the event is saved.</p></div></main>;
  const room = eventControlRoom(event), unlocked = room.accessMode !== "passcode" || proof === `${token}:${room.passcodeHash}`;
  if (!unlocked) return <main className="flex min-h-dvh items-center justify-center bg-[#f5f8f1] p-6"><form className="w-full max-w-sm space-y-5 rounded-2xl border border-[#dde5d8] bg-white p-7" onSubmit={async e => {
    e.preventDefault(); setBusy(true);
    try { const hash = await hashControlPasscode(passcode, room.passcodeSalt || ""); if (hash !== room.passcodeHash) throw Error("That passcode doesn’t match. Check with the planner and try again."); setProof(`${token}:${hash}`); setPasscode(""); setError(""); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "Could not open the board."); }
    finally { setBusy(false); }
  }}><h1 className="text-xl font-semibold">Your crew board</h1><p className="text-sm leading-6 text-text-secondary">Enter the passcode your planner shared. No account needed.</p><Input label="Crew passcode" type="password" required autoComplete="off" value={passcode} onChange={e => setPasscode(e.target.value)} />{error && <p role="alert" className="text-sm text-error">{error}</p>}<Button loading={busy} type="submit">Open board</Button></form></main>;
  function report(areaId: string, status: ControlStatus, note: string) {
    try { updatePlannerEvent(event!.id, current => reportControlStatus(current, token, crewId, areaId, status, note, undefined, room.accessMode === "passcode" ? room.passcodeHash : undefined)); setError(""); return true; }
    catch (problem) { setError(problem instanceof Error ? problem.message : "Could not send the update. Try again."); return false; }
  }
  return <main className="min-h-dvh bg-[#edf2e9] px-0 sm:px-5 sm:py-8"><div className="mx-auto max-w-md overflow-hidden border-x border-[#dce5d8] bg-white sm:rounded-3xl sm:border"><CrewBoard eventName={event.name} date={event.date} room={room} crewId={crewId} onCrewChange={id => { setCrewId(id); setError(""); }} onReport={report} error={error} /></div></main>;
}
