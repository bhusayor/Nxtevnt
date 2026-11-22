"use client";

import Image from "next/image";
import { useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, FileText, Globe2, Handshake, Star, Users, Wallet } from "@/components/ui/icons";
import styles from "./event-journey.module.css";

const steps = [
  { id: "planner", tab: "Start", title: "Start with the brief.", description: "Add your client, date and the first details. Start with a free lead if the event hasn’t booked yet.", image: "/images/landing/audiences/planner.webp", icon: CalendarDays, sample: "Chidinma & Tobi", detail: "Traditional wedding · Lagos", action: "Save the brief", result: "Brief saved" },
  { id: "budget", tab: "Budget", title: "Give every cost a place.", description: "Set a limit, then track quotes, invoices and payments against it.", image: "/images/auth/gala-dinner.jpg", icon: Wallet, sample: "Reception budget", detail: "₦4,800,000 planned of ₦6,000,000", action: "Set the budget", result: "₦1,200,000 left to allocate" },
  { id: "vendor", tab: "Vendors", title: "Bring the team together.", description: "Assign a vendor to each service so everyone knows who is handling what.", image: "/images/vendors/cocktail-bar.jpg", icon: Handshake, sample: "Classic Bar Co.", detail: "Cocktails & bar service", action: "Assign to bar service", result: "Vendor assigned" },
  { id: "proposal", tab: "Proposal", title: "Put the plan in their hands.", description: "Share the scope and costs so your client can review the plan before deciding.", image: "/images/auth/wedding-reception.jpg", icon: FileText, sample: "Reception proposal", detail: "Venue, styling & guest services", action: "Preview client approval", result: "Proposal approved" },
  { id: "website", tab: "Guest site", title: "Give guests one link.", description: "Share the date, venue and dress code on the guest website, then collect replies in one place.", image: "/images/auth/nigerian-traditional-wedding.jpg", icon: Globe2, sample: "You’re invited", detail: "Chidinma & Tobi · Lagos", action: "Try an RSVP", result: "1 guest confirmed" },
  { id: "day", tab: "Event day", title: "Let the day unfold.", description: "Check guests in and keep your crew working from the same timeline.", image: "/images/auth/nigerian-wedding-party.jpg", icon: Users, sample: "Guest check-in", detail: "Ada Okeke · Table 04", action: "Check in Ada", result: "Ada has arrived" },
  { id: "review", tab: "Review", title: "Close with a thank you.", description: "Settle the last payments, ask for a review and keep the lessons for next time.", image: "/images/auth/wedding-reception.jpg", icon: Star, sample: "Client review", detail: "Chidinma & Tobi · Reception", action: "Preview review request", result: "Review request ready" },
] as const;

const number = (index: number) => String(index + 1).padStart(2, "0");

export function EventJourney() {
  const [active, setActive] = useState(0);
  const [method, setMethod] = useState<"manual" | "nimi">("manual");
  const [completed, setCompleted] = useState<string[]>([]);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const step = steps[active];
  const Icon = step.icon;
  const done = completed.includes(step.id);
  const last = active === steps.length - 1;

  function select(index: number) {
    if (index >= 0 && index < steps.length) setActive(index);
  }

  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y) * 1.5) select(active + (x < 0 ? 1 : -1));
  }

  function advance() {
    if (last) {
      setCompleted([]);
      setMethod("manual");
    }
    select(last ? 0 : active + 1);
  }

  const usingNimi = active === 0 && method === "nimi";
  return <div className={styles.experience} aria-label="Interactive event walkthrough">
    <nav className={styles.index} aria-label="Event steps">
      <ol className={styles.steps}>
        {steps.map((item, index) => <li key={item.id} data-step={index}>
          <button type="button" aria-label={`Step ${index + 1}: ${item.tab}`} aria-current={active === index ? "step" : undefined} onClick={() => select(index)}>
            <span className={styles.stepNumber}>{completed.includes(item.id) ? <Check aria-hidden="true" /> : number(index)}</span>
            <strong>{item.tab}</strong>
            <ArrowRight className={styles.stepArrow} aria-hidden="true" />
          </button>
        </li>)}
      </ol>
      <label className={styles.mobileIndex}>
        <span className={styles.mobileCount}>{number(active)} / {number(steps.length - 1)}</span>
        <select aria-label="Choose an event step" value={active} onChange={event => select(Number(event.target.value))}>
          {steps.map((item, index) => <option key={item.id} value={index}>{item.tab}</option>)}
        </select>
        <ChevronDown aria-hidden="true" />
      </label>
    </nav>
    <div className={styles.stage} data-journey-scene={step.id}>
      <div className={styles.cover}
        onPointerDown={event => {
          if (event.pointerType === "touch") touchStart.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={finishSwipe}
        onPointerCancel={() => { touchStart.current = null; }}>
        <div className={styles.photo} key={step.id} aria-hidden="true">
          <Image src={step.image} alt="" fill sizes="(max-width: 760px) 90vw, 780px" />
        </div>
        <span className={styles.photoLabel}>Chidinma &amp; Tobi · Lagos</span>
      </div>
      <div className={styles.workspace}>
        <div className={styles.chapter} key={step.id}>
          <p className={styles.chapterIndex}>{step.tab}</p>
          <h3>{step.title}</h3>
          <p>{step.description}</p>
        </div>
        <div className={styles.demo} key={`${step.id}-demo`}>
          <div className={styles.demoTop}><Icon aria-hidden="true" /><span>Sample event</span></div>
          {active === 0 && <div className={styles.methods} aria-label="How to start">
            <button type="button" aria-pressed={method === "manual"} onClick={() => setMethod("manual")}>Manually</button>
            <button type="button" aria-pressed={method === "nimi"} onClick={() => setMethod("nimi")}>With Nimi</button>
          </div>}
          <h4>{usingNimi ? "Draft a brief with Nimi" : step.sample}</h4>
          <p>{usingNimi ? "Try a planning prompt in the Nimi preview." : step.detail}</p>
          {done && step.id === "budget" && <div className={styles.budgetProgress} role="meter" aria-label="Share of budget planned" aria-valuenow={80}><span /></div>}
          {usingNimi ? <a className={styles.demoAction} href="#nimi">Try Nimi <ArrowRight aria-hidden="true" /></a>
            : <button type="button" className={styles.demoAction} aria-disabled={done} onClick={() => {
              if (!done) setCompleted(current => [...current, step.id]);
            }}><span aria-live="polite">{done ? step.result : step.action}</span>{done ? <Check aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}</button>}
        </div>
      </div>
      <div className={styles.controls}>
        <button type="button" disabled={active === 0} onClick={() => select(active - 1)} aria-label="Previous event step"><ArrowLeft aria-hidden="true" /> <span>Back</span></button>
        <p className={styles.stepStatus} aria-live="polite">Step {active + 1} of {steps.length}</p>
        <button type="button" onClick={advance} aria-label={last ? "Restart event walkthrough" : "Next event step"}><span>{last ? "Start again" : `Next: ${steps[active + 1].tab}`}</span><ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  </div>;
}
