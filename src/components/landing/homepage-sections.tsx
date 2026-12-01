"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Star } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { useDirectoryProviders } from "./directory-providers";
import styles from "./homepage-sections.module.css";
import publicStyles from "./public-pages.module.css";
import { cityOptions, costStyles, estimateEventCost, eventTypeOptions, formatCostRange, type CostCity, type CostEventType, type CostStyle } from "./public-cost-estimate";
import { PricingPlans } from "./pricing-plans";
import { demoPricing, formatCreditPrice } from "./public-demo-pricing";

export { HomepageRoles } from "./homepage-roles";

const journey = [
  { title: "Find each other.", planner: "Shows new clients a public profile with reviews and available dates.", client: "Browses planner profiles and reads reviews from real events.", note: "Already working together? The planner invites the client with one link.", heading: "Your people are here.", image: "/images/landing/audiences/planner.webp", rows: ["Public profiles", "Reviews from real events", "Available dates"], action: "Browse the directory", href: "/directory" },
  { title: "The brief and the proposal.", planner: "Turns notes into a priced proposal using their own templates.", client: "Answers one short questionnaire about the event they want.", note: "The brief, the scope and the numbers stay with the same event.", heading: "A proposal worth saying yes to.", image: "/images/auth/gala-dinner.jpg", rows: ["The brief · 350 guests in Lagos", "The scope · venue, styling and catering", "The proposal · ready for review"], action: "Start a proposal", href: "/signup" },
  { title: "The event is confirmed.", planner: "Uses one credit to open the full planning tools.", client: "Approves the proposal.", note: "Everything before this is free, and planning stays free for clients.", heading: "Same event. Ready to plan.", image: "/images/auth/nigerian-traditional-wedding.jpg", rows: ["Proposal approved", "Event confirmed", "Planning tools open"], action: "See how credits work", href: "#pricing" },
  { title: "Plan, book and track.", planner: "Keeps vendors, tasks and payments in one place.", client: "Sees what is booked, paid and still due.", note: "One shared view of what is done and what needs attention.", heading: "Nothing left in a message thread.", image: "/images/vendors/cocktail-bar.jpg", rows: ["Catering · booking confirmed", "Venue deposit · payment recorded", "Final menu · awaiting approval"], action: "Start your event plan", href: "/signup" },
  { title: "Guests and the big day.", planner: "Runs the agenda and the team on the day.", client: "Shares one link where guests RSVP and find their table.", note: "After the day, everyone who worked the event can review each other. That is how the next client finds you.", heading: "Everyone knows where to be.", image: "/images/auth/nigerian-wedding-party.jpg", rows: ["Guests · RSVPs and seating ready", "Crew · the day’s plan in hand", "Celebration · all together"], action: "Explore the guest website", href: "#guests" },
];

export function HomepageJourney() {
  const [step, setStep] = useState(0);
  const story = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLElement>(null);
  const stages = useRef<Array<HTMLLIElement | null>>([]);
  const current = journey[step];

  function readingLine() {
    const vh = window.innerHeight;
    const card = preview.current;
    if (!card || getComputedStyle(card).position !== "sticky") return vh * 0.45;

    const top = parseFloat(getComputedStyle(card).top);
    return window.matchMedia("(max-width: 760px)").matches
      ? top + card.offsetHeight + 32
      : Math.min(vh * 0.48, top + card.offsetHeight * 0.5);
  }

  useEffect(() => {
    let frame: number | null = null;

    function syncStage() {
      frame = null;
      const bounds = story.current?.getBoundingClientRect();
      if (!bounds || bounds.top > window.innerHeight || bounds.bottom < 0) return;

      const line = readingLine();
      let active = 0;
      stages.current.forEach((stage, index) => {
        if (stage && stage.getBoundingClientRect().top <= line + 1) active = index;
      });
      setStep(active);
    }

    function scheduleSync() {
      if (frame === null) frame = window.requestAnimationFrame(syncStage);
    }

    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync);
    scheduleSync();
    return () => {
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", scheduleSync);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, []);

  function chooseStage(index: number) {
    setStep(index);
    const stage = stages.current[index];
    if (!stage) return;
    window.scrollBy({
      top: stage.getBoundingClientRect().top - readingLine() + 1,
      behavior: "instant",
    });
  }

  return (
    <section id="event-journey" className={`${styles.section} ${styles.journey}`} aria-labelledby="journey-title">
      <div className={styles.container}>
        <header className={styles.intro} data-reveal>
          <p className={styles.eyebrow}>How an event runs</p>
          <h2 id="journey-title">From first hello<br />to the big day.</h2>
          <p>For weddings, Owambes, conferences, birthdays and more.</p>
        </header>
        <div className={styles.journeyStory} ref={story}>
          <figure id="journey-preview" className={styles.journeyPreview} ref={preview} aria-label="Sample event preview">
            <div className={styles.journeyImages}>
              {journey.map((item, index) => (
                <Image key={item.image} src={item.image} alt="" fill data-current={index === step}
                  sizes="(max-width: 760px) calc(100vw - 40px), (max-width: 1144px) 46vw, 504px" />
              ))}
            </div>
            <div className={styles.previewMeta}>
              <span>Chidinma &amp; Tobi · Sample event</span>
              <span>{step + 1} / {journey.length}</span>
            </div>
            <figcaption className={styles.previewCaption} key={step}>
              <strong>{current.heading}</strong>
              <ul>{current.rows.map(row => <li key={row}><Check size={15} aria-hidden="true" />{row}</li>)}</ul>
            </figcaption>
          </figure>
          <ol className={styles.journeyTimeline} aria-label="Stages of an event">
            {journey.map((item, index) => (
              <li key={item.title} ref={node => { stages.current[index] = node; }} data-current={index === step}>
                <h3>
                  <button type="button" aria-pressed={index === step} aria-controls="journey-preview" onClick={() => chooseStage(index)}>
                    <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                    {item.title}
                  </button>
                </h3>
                <div className={styles.timelineCopy}>
                  <p><strong>Planner</strong> {item.planner}</p>
                  <p><strong>Client</strong> {item.client}</p>
                  <p className={styles.timelineNote}>{item.note}</p>
                  <Link href={item.href} className={styles.textLink}>{item.action}</Link>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

const guestTabs = ["RSVP", "Our story", "Agenda", "Registry", "FAQs"] as const;
const themes = ["Garden", "Rose", "Slate", "Noir"] as const;

export function HomepageGuestWebsite() {
  const [reply, setReply] = useState<"yes" | "no" | "plus" | null>(null);
  const [tab, setTab] = useState<typeof guestTabs[number]>("RSVP");
  const [theme, setTheme] = useState<typeof themes[number]>("Garden");
  return <section id="guests" className={`${styles.section} ${styles.guest}`} aria-labelledby="guest-title"><div className={`${styles.container} ${styles.guestLayout}`}>
    <div data-reveal><header className={styles.intro}><p className={styles.eyebrow}>Guest websites, RSVPs &amp; forms</p><h2 id="guest-title">Build your event website in minutes.<br />Let the countdown begin.</h2><p>Pick a theme, add your story and photos, and share one link. Every answer lands in your guest list.</p></header>
      <div className={styles.guestFeatureCopy}><article><h3>A website without a designer</h3><p>Ready-made themes, your photos, story, FAQs and dress code. A site that feels like your event.</p></article><article><h3>RSVPs that keep themselves organised</h3><p>Plus-ones, meal choices and custom questions. Invitations, reminders and replies, together.</p></article><p>Forms for aso ebi orders and song requests land in the same guest list.</p></div>
      <div className={styles.ctaActions}><Link href="/signup" className={styles.primary}>Create your event website</Link></div>
      <ul className={styles.guestFeatures}><li><Check size={16} aria-hidden="true" />Everyone welcome or adults only</li><li><Check size={16} aria-hidden="true" />Public or strictly by invitation</li><li><Check size={16} aria-hidden="true" />Registry in your currency: ₦ · £ · € · $ · CAD</li></ul>
      <aside id="guest-help" className={styles.guestHelp}><h3>Have an invitation?</h3><p>Open the link your host sent you. No account needed.</p></aside>
    </div>
    <div className={styles.invitationWrap} data-reveal="media">
      <div id="guest-website-preview" className={styles.invitation} data-guest-theme={theme}>
        <div className={styles.browserBar}><span aria-hidden="true">● ● ●</span><span>adaeze-tobi.nxtevnt · Preview</span></div>
        <div className={styles.invitationPhoto}><Image src="/images/auth/wedding-reception.jpg" alt="A candlelit wedding reception with floral arrangements" fill sizes="(max-width: 760px) 90vw, 500px" /><div><p>Together with their families</p><h3>Adaeze &amp; Tobi</h3><p>14 February 2027 · Victoria Island, Lagos</p></div></div>
        <div className={styles.guestTabs} aria-label="Explore the sample guest website">{guestTabs.map(item => <button key={item} type="button" aria-pressed={tab === item} aria-controls="guest-preview-content" onClick={() => setTab(item)}>{item}</button>)}</div>
        <div id="guest-preview-content" className={styles.invitationBody} key={tab}>
          {tab === "RSVP" && <><p className={styles.eyebrow}>A seat with your name on it</p><h4>Will you be joining us, Chioma?</h4><fieldset className={styles.rsvp}><legend>Choose your reply</legend>{([["yes", "Joyfully accept"], ["no", "Regretfully decline"], ["plus", "Accept with +1"]] as const).map(([value, text]) => <button key={value} type="button" aria-pressed={reply === value} onClick={() => setReply(value)}>{text}</button>)}</fieldset><p className={styles.rsvpResult} role="status">{reply === "yes" ? "You’re on the preview guest list. See you there!" : reply === "plus" ? "Two seats for you. We can’t wait!" : reply === "no" ? "Thank you for letting your hosts know." : "Your invitation, your details, one little link."}</p></>}
          {tab === "Our story" && <><p className={styles.eyebrow}>How it started</p><h4>A Lagos evening. A shared table.</h4><p>We met at a friend’s birthday, stayed long after the music stopped, and never stopped talking. Now we get to celebrate with you.</p><p className={styles.smallNote}>A sample story for this preview.</p></>}
          {tab === "Agenda" && <><p className={styles.eyebrow}>The day, at a glance</p><h4>Come for the vows. Stay for the dancing.</h4><dl className={styles.agenda}>{[["2:00 PM", "Ceremony · The garden"], ["4:00 PM", "Reception · The hall"], ["7:00 PM", "Dinner & dancing"]].map(([time, event]) => <div key={time}><dt>{time}</dt><dd>{event}</dd></div>)}</dl></>}
          {tab === "Registry" && <><p className={styles.eyebrow}>With love</p><h4>Your presence means the most.</h4><p>If you’d like to give a gift, our registry brings our wishes into one place.</p><div className={styles.registryPreview}><span>Our honeymoon fund</span><strong>₦ · £ · € · $ · CAD</strong></div><p className={styles.smallNote}>Sample registry. No payments are taken here.</p></>}
          {tab === "FAQs" && <><h4>A few things before the day</h4><details className={styles.guestQuestion}><summary>What should I wear?</summary><p>Garden formal. Think light fabrics and shoes you can dance in.</p></details><details className={styles.guestQuestion}><summary>Can I bring someone?</summary><p>Your invitation includes any plus-one places. Choose “Accept with +1” if it is shown.</p></details></>}
        </div>
        <div className={styles.guestCounts}><span><strong>{312 + (reply === "yes" ? 1 : reply === "plus" ? 2 : 0)}</strong> attending</span><span><strong>{96 - (reply ? 1 : 0)}</strong> awaiting</span><span><strong>{42 + (reply === "no" ? 1 : 0)}</strong> can’t make it</span></div>
      </div>
      <div id="guest-themes" className={styles.themes} role="group" aria-label="Choose a preview theme">
        {themes.map(name => (
          <button type="button" key={name} data-guest-theme={name} aria-pressed={theme === name}
            aria-controls="guest-website-preview" onClick={() => setTheme(name)}>
            <i aria-hidden="true" />{name}
          </button>
        ))}
      </div>
    </div>
  </div></section>;
}

export function HomepageDiscovery() {
  const [guests, setGuests] = useState(300);
  const [level, setLevel] = useState<CostStyle>("Standard");
  const [eventType, setEventType] = useState<CostEventType>("Wedding");
  const [city, setCity] = useState<CostCity>("Lagos");
  const providers = useDirectoryProviders();
  const estimate = estimateEventCost(guests, eventType, city, level);
  return <section id="discovery" className={styles.section} aria-labelledby="discovery-title"><div className={styles.container}>
    <header className={styles.intro} data-reveal><p className={styles.eyebrow}>A good place to start</p><h2 id="discovery-title">Find your people,<br />plan your budget.</h2></header>
    <div className={styles.discoveryGrid}>
      <article className={styles.directoryCard} data-reveal>
        <div className={styles.discoveryBody}>
          <p className={styles.eyebrow}>The directory</p>
          <h3>Looking for a planner<br />or a vendor?</h3>
          <p>Browse by service and city.</p>
          <ul className={styles.profileList}>
            {providers.map(profile => <li key={profile.id}>
              <Link href={profile.href} className={styles.profileRow}>
                <Image src={profile.logo || profile.cover} alt="" width={48} height={48} />
                <div className={styles.profileText}>
                  <strong>{profile.name}</strong>
                  <p>{(profile.type === "planners" ? "Planner" : profile.services.join(" & ")) + (profile.city ? ` · ${profile.city}` : "")}</p>
                </div>
                <span className={styles.profileRating}>
                  <Star weight={profile.rating === undefined ? "regular" : "fill"} aria-hidden="true" size={14} />
                  {profile.rating === undefined ? "No reviews" : <span>{profile.rating.toFixed(1)}<span className="sr-only"> out of 5 stars</span></span>}
                </span>
                <ArrowUpRight className={styles.profileArrow} size={14} aria-hidden="true" />
              </Link>
            </li>)}
          </ul>
          <small className={styles.smallNote}>Vendor profiles and ratings are for demo.</small>
          <Link href="/directory" className={styles.textLink}>Browse directory<span className={styles.arrowCircle} aria-hidden="true">↗</span></Link>
        </div>
      </article>
      <article className={styles.costCard} data-reveal>
        <p className={styles.eyebrow}>The cost guide</p>
        <h3>How much does an event<br />cost in Nigeria?</h3>
        <p>Get a starting range for your event.</p>
        <div className={styles.estimateFields}>
          <div className={styles.estimateOptions}>
            <Select label="Event type" value={eventType} options={eventTypeOptions} onValueChange={value => setEventType(value as CostEventType)} className={publicStyles.costSelect} contentClassName={publicStyles.costSelectMenu} />
            <Select label="City" value={city} options={cityOptions} onValueChange={value => setCity(value as CostCity)} className={publicStyles.costSelect} contentClassName={publicStyles.costSelectMenu} />
          </div>
          <fieldset><legend>Style of event</legend>
            {(Object.keys(costStyles) as CostStyle[]).map(item => <button type="button" key={item} aria-pressed={level === item} onClick={() => setLevel(item)}>{item}</button>)}
          </fieldset>
          <label htmlFor="estimate-guests">Guests <strong>{guests}</strong></label>
          <input id="estimate-guests" type="range" min={50} max={1000} step={25} value={guests} onChange={event => setGuests(Number(event.target.value))} />
          <div className={styles.estimateTotal} aria-live="polite"><span>Illustrative starting range</span><strong>{formatCostRange(estimate)}</strong></div>
        </div>
        <small>Demo estimates. Actual quotes vary.</small>
        <Link href="/cost-guide" className={styles.textLink}>See the full cost guide<span className={styles.arrowCircle} aria-hidden="true">↗</span></Link>
      </article>
    </div>
  </div></section>;
}

export function HomepagePricing() {
  const bundles = useRef<HTMLDetailsElement>(null);
  const bundleSummary = useRef<HTMLElement>(null);

  function showBundles() {
    const details = bundles.current;
    if (!details) return;
    details.open = true;
    bundleSummary.current?.focus({ preventScroll: true });
    details.scrollIntoView({ block: "start" });
  }

  return <section id="pricing" className={`${styles.section} ${styles.pricing}`} aria-labelledby="pricing-title"><div className={styles.container}>
    <header className={styles.intro} data-reveal><p className={styles.eyebrow}>Pricing</p><h2 id="pricing-title">Pay per event,<br />not per month.</h2><p>Free to get started. Pay as you go when you need more.</p></header>
    <PricingPlans reveal plannerAction={<button type="button" className={styles.primary} aria-controls="credit-bundles" onClick={showBundles}>See credit bundles</button>} />
    <details id="credit-bundles" ref={bundles} className={styles.bundleDetails}>
      <summary ref={bundleSummary}>Credit bundles<span aria-hidden="true">+</span></summary>
      <div className={styles.bundles}>{demoPricing.bundles.map(bundle => <div key={bundle.credits}><strong>{bundle.credits} {bundle.credits === 1 ? "credit" : "credits"}</strong><span>{formatCreditPrice(bundle.price)}</span></div>)}</div>
      <p>Example promotional prices. <Link href="/pricing#credit-bundles" className={styles.textLink}>Compare credit bundles</Link></p>
    </details>
  </div></section>;
}

