"use client";
import { Input } from "@/components/ui/input";


import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Check } from "@/components/ui/icons";
import styles from "./nimi-preview.module.css";

const originalDraft = { name: "Chidinma & Tobi", location: "Lagos", date: "12 December", guests: "210" };
const examples = {
  event: { label: "Event draft", title: "Draft an event from notes" },
  template: { label: "Templates", title: "Make a reusable template" },
  reminder: { label: "Reminders", title: "Set an event reminder" },
} as const;
type Scenario = keyof typeof examples;

export function NimiPreview() {
  const [scenario, setScenario] = useState<Scenario>("event");
  const [reminderTime, setReminderTime] = useState("09:00");
  const [templateItems, setTemplateItems] = useState([true, true, true]);
  const [showDraft, setShowDraft] = useState(false);
  const [editing, setEditing] = useState(false);
  const [approved, setApproved] = useState(false);
  const [draft, setDraft] = useState(originalDraft);
  const [pending, setPending] = useState(originalDraft);
  const video = useRef<HTMLVideoElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let started = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || document.hidden || motion.matches) player.pause();
      else if (!started) void player.play().then(() => { started = true; }).catch(() => {});
    }, { threshold: .3 });
    const pause = () => { if (document.hidden || motion.matches) player.pause(); };
    observer.observe(player);
    motion.addEventListener("change", pause);
    document.addEventListener("visibilitychange", pause);
    return () => { observer.disconnect(); motion.removeEventListener("change", pause); document.removeEventListener("visibilitychange", pause); };
  }, [scenario, showDraft]);

  function chooseScenario(next: Scenario) {
    video.current?.pause();
    setScenario(next);
    setShowDraft(true);
    setEditing(false);
    setApproved(false);
  }

  function review() {
    video.current?.pause();
    setShowDraft(true);
    requestAnimationFrame(() => reviewHeading.current?.focus({ preventScroll: true }));
  }

  return <section id="nimi" aria-labelledby="nimi-title" className={styles.section}>
    <div className={styles.layout}>
      <div className={styles.intro} data-reveal>
        <div className={styles.eyebrow}>
          <Image src="/images/brand/nimi-character.webp" alt="" width={76} height={76} className={styles.character} />
          <span>Meet Nimi</span>
        </div>
        <h2 id="nimi-title">Your AI planning assistant</h2>
        <p>Draft an event from notes, turn a brief into a reusable template, or set a reminder.</p>
        <div className={styles.options} role="group" aria-label="Try a Nimi example">
          {(Object.keys(examples) as Scenario[]).map(id => (
            <button key={id} type="button" aria-pressed={scenario === id} onClick={() => chooseScenario(id)} aria-controls="nimi-demonstration">
              {examples[id].label}
            </button>
          ))}
        </div>
      </div>
      <div id="nimi-demonstration" className={styles.preview} data-reveal="media">
        <header className={styles.previewHeader}>
          <strong>{examples[scenario].title}</strong>
          <span>Interactive preview</span>
        </header>
        <div className={styles.filmScreen} hidden={showDraft}><video ref={video} src="/videos/nimi/event.mp4" poster="/videos/nimi/event.webp" aria-label="Nimi prepares an event draft from notes" aria-describedby="nimi-video-note" muted playsInline controls controlsList="nodownload" preload="none" /></div>
        {showDraft && scenario === "event" && <div className={styles.details}>
          <p className={styles.request}><strong>Your request</strong>Draft Chidinma &amp; Tobi’s wedding from my notes. Lagos, 12 December, 210 guests.</p>
          <p className={styles.reply}>Here’s your event draft. Check the details before you approve it.</p>
          <div className={styles.draft}>
            <header><h3 ref={reviewHeading} tabIndex={-1}>{editing ? "Edit event details" : draft.name}</h3><span className={styles.status} data-approved={approved} role="status">{approved ? "Approved in preview" : "Draft"}</span></header>
            {editing ? <form className={styles.editForm} onSubmit={event => { event.preventDefault(); setDraft({ ...pending, name: pending.name.trim(), location: pending.location.trim(), date: pending.date.trim() }); setApproved(false); setEditing(false); }}>
              <label>Event name<input required maxLength={80} value={pending.name} onChange={event => setPending({ ...pending, name: event.target.value })} /></label>
              <label>Location<input required maxLength={60} value={pending.location} onChange={event => setPending({ ...pending, location: event.target.value })} /></label>
              <label>Date<input required maxLength={40} value={pending.date} onChange={event => setPending({ ...pending, date: event.target.value })} /></label>
              <label>Guests<Input required type="number" min={1} max={100000} value={pending.guests} onChange={event => setPending({ ...pending, guests: event.target.value })} /></label>
              <div className={styles.draftActions}><button type="submit" className={styles.approve} disabled={!pending.name.trim() || !pending.location.trim() || !pending.date.trim()}>Save preview changes</button><button type="button" className={styles.editButton} onClick={() => setEditing(false)}>Cancel</button></div>
            </form> : <><dl><div><dt>Event type</dt><dd>Traditional wedding</dd></div><div><dt>Location</dt><dd>{draft.location}</dd></div><div><dt>Date</dt><dd>{draft.date}</dd></div><div><dt>Guest count</dt><dd>{draft.guests}</dd></div></dl><div className={styles.draftActions}><button type="button" className={styles.approve} disabled={approved} onClick={() => setApproved(true)}><Check size={16} aria-hidden="true" />{approved ? "Approved" : "Approve draft"}</button><button type="button" className={styles.editButton} onClick={() => { setPending(draft); setEditing(true); }}>Edit details</button></div></>}
          </div>
        </div>}
        {showDraft && scenario === "template" && <div className={styles.details} key="template">
          <p className={styles.request}><strong>Your request</strong>Turn my catering brief into a template I can reuse for the next event.</p>
          <div className={styles.sampleFile}><span aria-hidden="true">↳</span><div><strong>Catering brief.pdf</strong><span>Sample file · 3 sections</span></div></div>
          <p className={styles.reply}>Here’s the structure from your brief. Choose the sections to keep.</p>
          <div className={styles.draft}><header><h3>Catering brief</h3><span className={styles.status} data-approved={approved} role="status">{approved ? "Ready in preview" : "Template draft"}</span></header>
            <div className={styles.checklist}>{["Guest count & dietary needs", "Menu & service times", "Staffing, equipment & costs"].map((item, index) => <label key={item}><input type="checkbox" checked={templateItems[index]} onChange={() => { setTemplateItems(current => current.map((value, i) => i === index ? !value : value)); setApproved(false); }} />{item}</label>)}</div>
            <button type="button" className={styles.approve} disabled={approved || !templateItems.some(Boolean)} onClick={() => setApproved(true)}><Check size={16} aria-hidden="true" />{approved ? "Template ready" : "Approve template"}</button>
          </div>
        </div>}
        {showDraft && scenario === "reminder" && <div className={styles.details} key="reminder">
          <p className={styles.request}><strong>Your request</strong>Remind me to confirm the final guest count with the caterer tomorrow morning.</p>
          <p className={styles.reply}>Choose a time, then confirm your reminder.</p>
          <div className={styles.draft}><header><h3>Confirm the final guest count</h3><span className={styles.status} data-approved={approved} role="status">{approved ? "Set in preview" : "Draft"}</span></header><dl><div><dt>When</dt><dd>Tomorrow</dd></div><div><dt>Event</dt><dd>Chidinma &amp; Tobi</dd></div></dl>
            <label className={styles.timeLabel}>Time · Africa/Lagos<Input type="time" value={reminderTime} onChange={event => { setReminderTime(event.target.value); setApproved(false); }} /></label>
            <button type="button" className={styles.approve} disabled={approved || !reminderTime} onClick={() => setApproved(true)}><Check size={16} aria-hidden="true" />{approved ? `Preview reminder set for ${reminderTime}` : "Confirm reminder"}</button>
          </div>
        </div>}
        <footer className={styles.previewFooter}><p id="nimi-video-note">Preview only. Nothing is saved or sent.</p><button type="button" onClick={() => { if (showDraft) { if (video.current) video.current.currentTime = 0; setScenario("event"); setShowDraft(false); setApproved(false); setEditing(false); } else review(); }}>{showDraft ? "Replay demo" : "Try it yourself"}</button></footer>
      </div>
    </div>
  </section>;
}
