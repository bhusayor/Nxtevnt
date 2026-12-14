"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Download, RotateCcw } from "@/components/ui/icons";
import { formatEventDate } from "@/lib/planner-events";
import { readAnimatedInvitation, type AnimatedInvitation } from "@/lib/guest-invitations";
import { createInvitationFilm, invitationVideoDuration, recordInvitationVideo } from "@/lib/guest-invitation-video";

export function AnimatedInvitationCard({ invitation }: { invitation: AnimatedInvitation }) {
  const { appearance, date, kind, motion, title, venue } = invitation;
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<((elapsed: number) => void) | null>(null);
  const elapsed = useRef(0);
  const recording = useRef<AbortController | null>(null);
  const [playing, setPlaying] = useState(true);
  const [ready, setReady] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let active = true;
    void createInvitationFilm(target, { appearance, date, kind, motion, title, venue }).then(draw => {
      if (!active) return;
      renderer.current = draw;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reducedMotion) setPlaying(false);
      draw(reducedMotion ? invitationVideoDuration : 0);
      setReady(true);
    }).catch(() => { if (active) { setPlaying(false); setError("The invitation preview could not be opened."); } });
    return () => {
      active = false;
      recording.current?.abort();
    };
  }, [appearance, date, kind, motion, title, venue]);

  useEffect(() => {
    const draw = renderer.current;
    if (!ready || !playing || !draw) return;
    const start = performance.now() - elapsed.current;
    let frame = requestAnimationFrame(function animate(now) {
      elapsed.current = Math.min(invitationVideoDuration, now - start);
      draw(elapsed.current);
      if (elapsed.current < invitationVideoDuration) frame = requestAnimationFrame(animate);
      else setPlaying(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, playing]);

  async function download() {
    if (recording.current) return;
    const controller = new AbortController();
    recording.current = controller;
    setExporting(true);
    setError("");
    try {
      const file = await recordInvitationVideo(invitation, controller.signal);
      if (controller.signal.aborted) return;
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (problem) {
      if (!controller.signal.aborted) setError(problem instanceof Error ? problem.message : "Couldn’t download the invitation.");
    } finally {
      if (!controller.signal.aborted) {
        recording.current = null;
        setExporting(false);
      }
    }
  }

  const controls = "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-brand-primary hover:bg-surface-selected disabled:opacity-50";
  return <figure className="mx-auto max-w-[23rem]">
    <div data-appearance={appearance} data-motion={motion} className="relative overflow-hidden rounded-xl bg-[#182c23]">
      <canvas ref={canvas} aria-hidden="true" className="block aspect-[4/5] w-full" />
      {!ready && <p className="absolute inset-0 grid place-items-center px-4 text-center text-sm text-white">{error || "Preparing invitation…"}</p>}
    </div>
    <figcaption className="mt-2 flex flex-wrap justify-between gap-1.5">
      <span className="sr-only">{kind} · {title} · {formatEventDate(date)} · {venue}</span>
      <button type="button" disabled={!ready} className={controls} onClick={() => {
        if (playing) { setPlaying(false); return; }
        if (elapsed.current >= invitationVideoDuration) elapsed.current = 0;
        setPlaying(true);
      }}>
        {!playing && <RotateCcw aria-hidden="true" className="size-3.5" />} {playing ? "Pause" : "Play animation"}
      </button>
      <button type="button" disabled={!ready || exporting} className={controls} onClick={() => { void download(); }}>
        <Download aria-hidden="true" className="size-3.5" /> {exporting ? "Preparing video…" : "Download video"}
      </button>
      {ready && error && <p role="alert" className="w-full px-2 text-xs text-error">{error}</p>}
    </figcaption>
  </figure>;
}

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function InvitationPlayback() {
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash, () => null);
  const invitation = hash ? readAnimatedInvitation(hash) : null;
  return <main className="grid min-h-dvh place-items-center bg-[#f4f6ef] px-5 py-10">
    <div className="w-full max-w-xl">
      <h1 className="sr-only">Animated invitation</h1>
      {invitation ? <AnimatedInvitationCard key={hash} invitation={invitation} /> : <p className="rounded-xl border border-border-subtle bg-white p-6 text-center text-sm text-text-secondary">
        {hash === null ? "Opening invitation…" : "This invitation link is incomplete."}
      </p>}
    </div>
  </main>;
}
