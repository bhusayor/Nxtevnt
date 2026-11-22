"use client";

import Image from "next/image";
import styles from "./landing.module.css";

export type MediaKind = "planner" | "client" | "vendor" | "guest" | "budget" | "proposal" | "website" | "day" | "review";
const media: Record<MediaKind, { image: string; alt: string; label: string; title: string; detail: string }> = {
  planner: { image: "/images/auth/gala-dinner.jpg", alt: "A carefully arranged reception table with flowers and candlelight", label: "THE PLAN BEHIND THE DAY", title: "Every detail has its place.", detail: "The brief. The people. The next step." },
  client: { image: "/images/auth/nigerian-traditional-wedding.jpg", alt: "A couple celebrating their traditional wedding", label: "YOUR EVENT, YOUR CHOICES", title: "Make it feel like you.", detail: "Ideas to share. Decisions to make together." },
  vendor: { image: "/images/vendors/cocktail-bar.jpg", alt: "A bartender preparing drinks for an event", label: "THE PEOPLE WHO MAKE IT HAPPEN", title: "Good work finds its people.", detail: "Your services, connected to their event." },
  guest: { image: "/images/auth/nigerian-wedding-party.jpg", alt: "Friends and family dancing together at a Nigerian wedding", label: "ALL THAT’S LEFT IS TO SHOW UP", title: "You’re part of the day.", detail: "The invitation. The details. Your reply." },
  budget: { image: "/images/vendors/catering.jpg", alt: "Catering prepared for an event", label: "02 / SET THE BUDGET", title: "A place for every cost.", detail: "Budgeted → invoiced → paid" },
  proposal: { image: "/images/auth/gala-dinner.jpg", alt: "Flowers and table settings ready for a celebration", label: "04 / SHARE THE PROPOSAL", title: "Put the plan in their hands.", detail: "Scope, services and costs. Ready to review." },
  website: { image: "/images/auth/nigerian-traditional-wedding.jpg", alt: "A couple dressed for their traditional wedding", label: "05 / INVITE YOUR GUESTS", title: "One invitation. All the details.", detail: "The date, the place and a simple RSVP." },
  day: { image: "/images/auth/live-concert.jpg", alt: "A crowd celebrating together at a live event", label: "06 / ON THE DAY", title: "Keep everyone in step.", detail: "Guests arrive. The crew connects. The day unfolds." },
  review: { image: "/images/auth/wedding-reception.jpg", alt: "A couple sharing a dance at their reception", label: "07 / AFTER THE EVENT", title: "Keep the good things going.", detail: "Settle up. Say thank you. Learn for next time." },
};

export function EventMedia({ kind, compact = false }: { kind: MediaKind; compact?: boolean }) {
  const item = media[kind];
  return <figure className={`${styles.eventMedia} ${compact ? styles.compactMedia : ""}`} data-event-media={kind}>
    <Image key={item.image} src={item.image} alt={item.alt} fill sizes={compact ? "480px" : "(max-width: 760px) 90vw, 560px"} data-event-photo />
    {!compact && <figcaption className={styles.mediaCaption} key={kind}>
      <span>{item.label}</span><strong>{item.title}</strong><p>{item.detail}</p><div className={styles.mediaRule} aria-hidden="true"><i /></div>
    </figcaption>}
  </figure>;
}
