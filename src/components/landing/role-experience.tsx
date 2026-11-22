"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./landing.module.css";

type Role = "planner" | "client" | "vendor" | "guest";
const content = {
  planner: { image: "/images/auth/gala-dinner.jpg", alt: "A reception set with flowers, candles and carefully laid tables", tabs: ["The plan", "The budget", "The guests"], caption: "You see the whole picture." },
  client: { image: "/images/auth/nigerian-traditional-wedding.jpg", alt: "A Nigerian couple celebrating their traditional wedding", tabs: ["Your ideas", "Your decisions", "Your planner"], caption: "Every choice feels like you." },
  vendor: { image: "/images/vendors/cocktail-bar.jpg", alt: "A bartender preparing drinks for an event", tabs: ["Your profile", "Quote requests", "Bookings"], caption: "Be part of their next big day." },
  guest: { image: "/images/auth/nigerian-wedding-party.jpg", alt: "Friends and family celebrating at a Nigerian wedding", tabs: ["The invitation", "Your RSVP", "The details"], caption: "All you need. One invitation." },
};

export function RoleExperience({ kind }: { kind: Role }) {
  const [active, setActive] = useState(0);
  const [approved, setApproved] = useState(false);
  const [attending, setAttending] = useState(false);
  const item = content[kind];
  return <div className={styles.roleExperience} data-event-media={kind}>
    <Image data-event-photo src={item.image} alt={item.alt} fill sizes="(max-width: 760px) 92vw, 560px" />
    <div className={styles.experienceShade} />
    <span className={styles.experienceCaption}>{item.caption}</span>
    <div className={styles.experiencePanel}>
      <div className={styles.experienceTabs} role="tablist" aria-label={`${kind} preview`}>
        {item.tabs.map((tab, index) => <button type="button" role="tab" id={`${kind}-tab-${index}`} aria-controls={`${kind}-panel`} aria-selected={active === index} tabIndex={active === index ? 0 : -1} key={tab} onClick={() => setActive(index)} onKeyDown={event => {
          const next = event.key === "ArrowRight" ? (index + 1) % item.tabs.length : event.key === "ArrowLeft" ? (index + item.tabs.length - 1) % item.tabs.length : event.key === "Home" ? 0 : event.key === "End" ? item.tabs.length - 1 : null;
          if (next === null) return;
          event.preventDefault();
          setActive(next);
          document.getElementById(`${kind}-tab-${next}`)?.focus();
        }}>{tab}</button>)}
      </div>
      <div className={styles.experienceBody} role="tabpanel" id={`${kind}-panel`} aria-labelledby={`${kind}-tab-${active}`} key={active}>
        {kind === "planner" && <>
          {active === 0 && <><div className={styles.previewTitle}><strong>Chidinma & Tobi</strong><span>On track</span></div><div className={styles.previewRows}><p><i>✓</i> Venue confirmed <small>Done</small></p><p><i>✓</i> Proposal approved <small>Done</small></p><p><i>◷</i> Final guest count <small>Up next</small></p></div></>}
          {active === 1 && <><div className={styles.previewTitle}><strong>Every cost, accounted for.</strong></div><div className={styles.previewAmount}>₦4,800,000 <small>of ₦6,000,000 planned</small></div><div className={styles.previewBar}><span style={{ width: "80%" }} /></div><p className={styles.previewFootnote}>₦1,200,000 left in the budget</p></>}
          {active === 2 && <><div className={styles.previewTitle}><strong>A place for everyone</strong><span>RSVPs</span></div><div className={styles.previewNumbers}><div><strong>186</strong><span>Confirmed</span></div><div><strong>24</strong><span>Pending</span></div><div><strong>210</strong><span>Invited</span></div></div><p className={styles.previewFootnote}>From the first invitation to check-in.</p></>}
        </>}
        {kind === "client" && <>
          {active === 0 && <><div className={styles.previewTitle}><strong>The look of the day</strong><span>Mood board</span></div><div className={styles.previewMoodboard}>{["/images/auth/gala-dinner.jpg", "/images/vendors/wedding-cake.jpg", "/images/auth/nigerian-traditional-wedding.jpg"].map((src,i)=><Image key={src} src={src} alt={["Reception inspiration", "Cake inspiration", "Traditional wedding inspiration"][i]} width={140} height={90} />)}</div><p className={styles.previewFootnote}>Save the ideas you love. Share them with your planner.</p></>}
          {active === 1 && <><div className={styles.previewTitle}><strong>Reception flowers</strong><span>{approved ? "Confirmed" : "Your choice"}</span></div><p className={styles.previewText}>Ivory flowers, warm candlelight and a little gold.</p><button className={styles.previewAction} type="button" aria-pressed={approved} onClick={() => setApproved(!approved)}>{approved ? "✓ Choice confirmed" : "Try approving this idea"}</button></>}
          {active === 2 && <><div className={styles.previewTitle}><strong>Keep the conversation close</strong></div><p className={styles.previewMessage}>“The venue is confirmed. Shall we look at the menu next?”</p><p className={styles.previewFootnote}>Your planner · Everything stays with the event.</p></>}
        </>}
        {kind === "vendor" && <>
          {active === 0 && <><div className={styles.previewTitle}><strong>Classic Bar Co.</strong><span>Drinks & bar</span></div><p className={styles.previewText}>Good drinks. Thoughtful service. A night to remember.</p><div className={styles.previewRating}>★★★★★ <span>Lagos · Events & celebrations</span></div></>}
          {active === 1 && <><div className={styles.previewTitle}><strong>A new event enquiry</strong><span>Quote request</span></div><div className={styles.previewRows}><p>Chidinma & Tobi’s reception</p><p>200 guests <small>Lagos</small></p><p>Cocktails & bar service</p></div></>}
          {active === 2 && <><div className={styles.previewTitle}><strong>You’re on the team</strong><span>Booked</span></div><div className={styles.previewRows}><p>Chidinma & Tobi <small>Reception</small></p><p>Service <small>Drinks & bar</small></p><p>Next step <small>Confirm the menu</small></p></div></>}
        </>}
        {kind === "guest" && <>
          {active === 0 && <div className={styles.previewInvite}><span>YOU’RE INVITED</span><strong>Chidinma & Tobi</strong><p>A day for love. A night for dancing.</p><button className={styles.previewAction} type="button" onClick={() => setActive(1)}>Open your invitation</button></div>}
          {active === 1 && <><div className={styles.previewTitle}><strong>Will you be joining us?</strong></div><p className={styles.previewText}>{attending ? "We’ve saved you a place in this preview." : "Let your host know. It only takes a moment."}</p><button className={styles.previewAction} type="button" aria-pressed={attending} onClick={() => setAttending(!attending)}>{attending ? "✓ I’ll be there" : "Yes, I’ll be there"}</button></>}
          {active === 2 && <><div className={styles.previewTitle}><strong>See you in Lagos</strong></div><div className={styles.previewRows}><p>The reception <small>4:00 pm</small></p><p>Dress code <small>A touch of gold</small></p><p>Your invitation <small>Always close to hand</small></p></div></>}
        </>}
      </div>
      <span className={styles.experienceDemo}>Interactive preview</span>
    </div>
  </div>;
}
