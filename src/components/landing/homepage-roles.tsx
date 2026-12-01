"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./homepage-roles.module.css";

const roles = [
  { id: "planners", name: "Planner", title: "Run more events. Win more clients.", image: "/images/landing/audiences/planner.webp", alt: "Event planners checking arrangements together", details: [["Proposals that close", "Priced using your templates, approved by your client."], ["Budget and payments on the record", "Every vendor, instalment and receipt recorded."], ["Your team on track", "Tasks, reminders and roles across all your events, kept up to date."]], note: "Free until you win the job. Use a credit only when a client says yes.", action: "For planners" },
  { id: "clients", name: "Client", title: "See everything. Chase no one.", image: "/images/auth/nigerian-traditional-wedding.jpg", alt: "A couple celebrating their Nigerian traditional wedding", details: [["Know where things stand", "Progress, budget and payments as they happen."], ["Decide with confidence", "Review your planner’s proposal and approve it."], ["Bring your guests along", "Website, RSVPs and registry in one link."]], note: "Free for clients.", action: "For clients" },
] as const;


const supportingRoles = [
  { id: "vendors", title: "Vendors", text: "Get booked by clients who need you.", action: "For vendors", href: "/directory", image: "/images/vendors/cocktail-bar.jpg", update: "Payment recorded", symbol: "₦", path: "M540 6 C540 65 170 45 170 138" },
  { id: "guest-role", title: "Guests", text: "RSVP, seating and registry in one link.", action: "For guests", href: "#guests", image: "/images/auth/nigerian-wedding-party.jpg", update: "RSVP received", symbol: "✓", path: "M540 6 L540 138" },
  { id: "venues", title: "Venues", text: "Showcase your space for upcoming events.", action: "For venues", href: "/directory", image: "/images/auth/gala-dinner.jpg", update: "Venue booked", symbol: "✓", path: "M540 6 C540 65 910 45 910 138" },
];

export function HomepageRoles() {
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [selectedRole, setSelectedRole] = useState("planners");
  const [activeRoute, setActiveRoute] = useState<number | null>(null);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    const syncRole = () => {
      const id = window.location.hash.slice(1);
      if (id !== "planners" && id !== "clients") return;
      setSelectedRole(id);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (window.matchMedia("(max-width: 600px)").matches) {
          section.current?.querySelector<HTMLElement>(`#${id}`)?.scrollIntoView({ block: "start" });
        }
      });
    };
    syncRole();
    window.addEventListener("hashchange", syncRole);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", syncRole);
    };
  }, []);

  useEffect(() => {
    const element = section.current;
    if (!element) return;
    let inView = false;
    const sync = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    }, { threshold: 0.15 });
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return <section ref={section} className={styles.section} aria-labelledby="roles-title" data-running={visible && !paused}>
    <div className={styles.container}>
      <header className={styles.intro} data-reveal>
        <p className={styles.eyebrow}>Plan together</p>
        <h2 id="roles-title">One event. Two sides. <span>Same workspace.</span></h2>
      </header>
      <div className={styles.roleSwitch} aria-label="Explore your role">
        {roles.map(role => <button key={role.id} type="button" aria-pressed={selectedRole === role.id} aria-controls={role.id} onClick={() => setSelectedRole(role.id)}>{role.name}</button>)}
      </div>
      <div className={styles.main}>
        {roles.map(role => <article id={role.id} key={role.id} className={styles.role} data-selected={selectedRole === role.id}>
          <header className={styles.roleHeading}>
            <Image src={role.image} alt={role.alt} width={64} height={76} />
            <div><p className={styles.eyebrow}>{role.name}</p><h3>{role.title}</h3></div>
          </header>
          <ol>{role.details.map(([title, text], index) => <li key={title}>
            <span className={styles.number}>0{index + 1}</span>
            <div><h4>{title}</h4><p>{text}</p></div>
          </li>)}</ol>
          <div className={styles.roleFooter}><p className={styles.note}>{role.note}</p>
          <Link className={styles.primary} href="/signup">{role.action}<span className={styles.arrow} aria-hidden="true">↗</span></Link></div>
        </article>)}
        <div className={styles.event}>
          <div className={styles.eventPhoto}><Image src="/images/auth/gala-dinner.jpg" alt="Floral arrangements at a candlelit wedding reception" fill sizes="240px" /><span>Sample event</span></div>
          <div className={styles.eventBody}><p className={styles.eyebrow}>The shared event</p><h3>Chidinma &amp; Tobi</h3><p>12 December · Lagos · 350 guests</p></div>
          <span className={styles.eventNode} aria-hidden="true" />
        </div>
      </div>
      <div className={styles.connections} aria-hidden="true" data-focused={activeRoute !== null}>
        <svg viewBox="0 0 1080 144" preserveAspectRatio="none" fill="none">
          {supportingRoles.map((role, i) => <g key={role.id} data-active={activeRoute === i}>
            <path d={role.path} className={styles.track} />
            <circle cx={[170, 540, 910][i]} cy="138" r="4" className={styles.endpoint} />
            <circle r="3.5" className={styles.pulse} style={{ offsetPath: `path('${role.path}')`, animationDelay: `${i * -1.7}s` }} />
          </g>)}
        </svg>
        {supportingRoles.map((role, i) => <span key={role.id} className={styles.update} data-route={i} data-active={activeRoute === i}><i>{role.symbol}</i>{role.update}</span>)}
      </div>
      <div className={styles.support}>
        {supportingRoles.map((role, i) => <article id={role.id} key={role.id} className={styles.supportCard} onMouseEnter={() => setActiveRoute(i)} onMouseLeave={() => setActiveRoute(null)} onFocus={() => setActiveRoute(i)} onBlur={() => setActiveRoute(null)}>
          <Image src={role.image} alt="" width={68} height={90} />
          <div><h3>{role.title}</h3><p>{role.text}</p><span className={styles.mobileUpdate}><i aria-hidden="true">{role.symbol}</i>{role.update}</span><Link href={role.href}>{role.action}<span className={styles.arrow} aria-hidden="true">↗</span></Link></div>
        </article>)}
      </div>
      <div className={styles.caption}><p>The planner leads. Everyone stays connected.</p><button type="button" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? "Play animation" : "Pause animation"}<span aria-hidden="true">{paused ? "▷" : "Ⅱ"}</span></button></div>
    </div>
  </section>;
}
