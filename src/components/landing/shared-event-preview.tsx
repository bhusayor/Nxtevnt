"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { CalendarDays, MapPin } from "@/components/ui/icons";
import styles from "./shared-event-preview.module.css";

const updates = [
  { role: "Client", target: "cover", message: "Reception mood board approved", totals: [13, 186, 28] },
  { role: "Vendor", target: "bookings", message: "Classic Bar Co. confirmed the booking", totals: [14, 186, 28] },
  { role: "Guest", target: "replies", message: "A guest RSVP’d yes", totals: [14, 187, 28] },
  { role: "Planner", target: "tasks", message: "Final menu confirmed", totals: [14, 187, 29] },
] as const;

const coverPositions = [
  [[.19, .29], [.73, .37], [.47, .19], [.76, .66]],
  [[.12, .22], [.73, .37], [.55, .31], [.75, .56]],
  [[.25, .22], [.74, .34], [.55, .31], [.78, .64]],
  [[.18, .35], [.76, .28], [.49, .23], [.78, .64]],
] as const;

const metrics = [
  { key: "bookings", label: "Vendors booked", total: 18 },
  { key: "replies", label: "Confirmed RSVPs", total: 210 },
  { key: "tasks", label: "Tasks complete", total: 36 },
] as const;

export function SharedEventPreview() {
  const card = useRef<HTMLDivElement>(null);
  const cursors = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [intent, setIntent] = useState<boolean | null>(null);
  const playing = intent ?? motionAllowed;
  const update = updates[step];

  useEffect(() => {
    const stage = card.current;
    if (!stage) return;
    const preference = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let inView = false;
    const syncVisibility = () => setVisible(inView && !document.hidden);
    const syncPreference = () => setMotionAllowed(preference.matches);

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .28;
      syncVisibility();
    }, { threshold: .28 });
    observer.observe(stage);
    syncPreference();
    preference.addEventListener("change", syncPreference);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", syncPreference);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  useEffect(() => {
    if (!playing || !visible) return;
    const timer = window.setInterval(() => setStep(current => (current + 1) % updates.length), 3200);
    return () => window.clearInterval(timer);
  }, [playing, visible]);

  useEffect(() => {
    const stage = card.current;
    const layer = cursors.current;
    const cover = stage?.querySelector('[data-preview-target="cover"]');
    const target = stage?.querySelector(`[data-preview-target="${update.target}"]`);
    if (!stage || !layer || !cover || !target) return;

    const markers = Array.from(layer.children) as HTMLElement[];
    const placeMarkers = () => {
      const frame = stage.getBoundingClientRect();
      const photo = cover.getBoundingClientRect();
      const feature = target.getBoundingClientRect();

      markers.forEach((marker, index) => {
        const [left, top] = coverPositions[step][index];
        const atMetric = index === step && update.target !== "cover";
        const x = atMetric ? feature.left + feature.width * .54 : photo.left + photo.width * left;
        const y = atMetric ? feature.top - 5 : photo.top + photo.height * top;
        marker.style.setProperty("--cursor-x", `${Math.min(x - frame.left, frame.width - 66)}px`);
        marker.style.setProperty("--cursor-y", `${y - frame.top}px`);
      });
      layer.dataset.positioned = "true";
    };

    placeMarkers();
    const observer = new ResizeObserver(placeMarkers);
    observer.observe(stage);
    observer.observe(cover);
    return () => observer.disconnect();
  }, [step, update.target]);

  function movePhoto(event: PointerEvent<HTMLDivElement>) {
    if (!playing || !motionAllowed || event.pointerType !== "mouse") return;
    const frame = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - frame.left) / frame.width - .5;
    const y = (event.clientY - frame.top) / frame.height - .5;
    event.currentTarget.style.setProperty("--photo-x", `${x * 12}px`);
    event.currentTarget.style.setProperty("--photo-y", `${y * 9}px`);
  }

  return <section id="shared-event" aria-labelledby="shared-event-title" className={styles.section}>
    <div className={styles.layout}>
      <div className={styles.intro} data-reveal>
        <p className={styles.tagline}>Everyone. Everything. Together.</p>
        <h2 id="shared-event-title">One plan. A thousand moving parts. All in sync.</h2>
        <p className={styles.description}>The client approves. Your team gets it done. Vendors get booked. Guests say yes.</p>
        <p className={styles.coverage}>Budgets and payments · Vendor bookings · Tasks and approvals</p>
      </div>

      <div data-reveal="media">
        <div ref={card} className={styles.preview} role="group" aria-label="Sample event workspace" onPointerMove={movePhoto} onPointerLeave={event => {
          event.currentTarget.style.removeProperty("--photo-x");
          event.currentTarget.style.removeProperty("--photo-y");
        }}>
          <div className={styles.cover} data-preview-target="cover">
            <Image src="/images/auth/gala-dinner.jpg" alt="A wedding reception table set with flowers and candles" fill sizes="(max-width: 550px) calc(100vw - 40px), 515px" />
            <span className={styles.sampleLabel}>Example event · Sample activity</span>
            <div className={styles.eventDetails}>
              <h3>Chidinma &amp; Tobi</h3>
              <p><span><CalendarDays aria-hidden="true" /> 12 December</span><span><MapPin aria-hidden="true" /> Lagos</span></p>
            </div>
          </div>

          <dl className={styles.metrics}>
            {metrics.map(({key, label, total}, index) => <div key={key} data-preview-target={key} data-active={update.target === key}>
              <dt>{label}</dt>
              <dd><strong>{update.totals[index]}</strong><span> / {total}</span></dd>
            </div>)}
          </dl>

          <div className={styles.activity}>
            <div aria-live="off">
              <p className={styles.activityText} key={step}>{update.message}</p>
            </div>
            <button type="button" className={styles.playback} aria-label={playing ? "Pause event preview" : "Play event preview"} onClick={() => setIntent(!playing)}>
              {playing ? "Pause" : "Play"}
            </button>
          </div>

          <div ref={cursors} className={styles.cursors} data-playing={playing && visible} aria-hidden="true">
            {updates.map(({role, target}, index) => <div
              key={role} className={styles.cursor} data-role={role} data-current={index === step}
              data-at-metric={index === step && target !== "cover"}
            >
              <svg viewBox="0 0 20 20"><path d="M3 2.5 16 8l-6 2-2 6Z" /></svg><span>{role}</span>
            </div>)}
          </div>
        </div>
      </div>
    </div>
  </section>;
}
