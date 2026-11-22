"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowLeft, ArrowRight } from "@/components/ui/icons";
import styles from "./landing.module.css";

const quotes = [
  { role: "Planner", quote: "I can see what needs attention without going through every chat.", detail: "Tasks, vendor payments and guest updates in one place.", image: "/images/auth/gala-dinner.jpg" },
  { role: "Client", quote: "I know what needs my approval and how the plans are coming along.", detail: "Shared ideas, clear decisions and a guest list you control.", image: "/images/auth/nigerian-traditional-wedding.jpg" },
  { role: "Vendor", quote: "The request comes with an event and a brief. I know what to respond to.", detail: "Services, quotes and conversations tied to the right event.", image: "/images/design-system/vendor-floral-studio.png" },
];

export function LandingTestimonials() {
  const [active, setActive] = useState(0);
  const item = quotes[active];
  return <div className={styles.testimonialCard}>
    <div className={styles.testimonialImage}><Image src={item.image} alt="Event inspiration" fill sizes="(max-width: 760px) 90vw, 40vw" /></div>
    <div className={styles.testimonialCopy}>
      <p className={styles.eyebrow}>SAMPLE TESTIMONIAL · {item.role.toUpperCase()}</p>
      <div aria-live="polite"><blockquote>“{item.quote}”</blockquote><p className={styles.quoteDetail}>{item.detail}</p></div>
      <div className={styles.quoteControls}><span>{String(active+1).padStart(2,"0")} / 03</span><div><button type="button" aria-label="Previous sample testimonial" onClick={()=>setActive((active+quotes.length-1)%quotes.length)}><ArrowLeft /></button><button type="button" aria-label="Next sample testimonial" onClick={()=>setActive((active+1)%quotes.length)}><ArrowRight /></button></div></div>
    </div>
  </div>;
}
