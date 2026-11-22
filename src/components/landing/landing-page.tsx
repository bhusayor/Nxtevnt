"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { BrandMark } from "@/components/nextevnt/brand-logo";
import { Check } from "@/components/ui/icons";
import styles from "./landing.module.css";
import { EventFooterScene } from "./event-footer-scene";
import { HeroOrbit } from "./hero-orbit";
import { RoleExperience } from "./role-experience";
import { LandingNavigation } from "./landing-navigation";
import { NimiPreview } from "./nimi-preview";
import { LandingFaq } from "./landing-faq";
import { EventJourney } from "./event-journey";
import { HeroVideo } from "./hero-video";
import { LandingTestimonials } from "./landing-testimonials";
import { useLandingMotion } from "./use-landing-motion";
import { creditPacks } from "@/lib/planner-credits";

const audiences = [
  { id: "planners", name: "Planners" },
  { id: "clients", name: "Clients" },
  { id: "vendors", name: "Vendors" },
  { id: "guests", name: "Guest website" },
];


function Wordmark() {
  return <Link href="/" aria-label="NXTEVNT home" className={styles.wordmark}><BrandMark />NXTEVNT</Link>;
}

function FeatureList({ items }: { items: string[] }) {
  return <ul className={styles.features}>{items.map(item => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>;
}


export function LandingPage() {
  const page = useRef<HTMLDivElement>(null);
  useLandingMotion(page, false);


  return <div ref={page} className={styles.page}>
    <a href="#main" className={styles.skip}>Skip to content</a>
    <LandingNavigation brand={<Wordmark />} />

    <main id="main">
      <section className={`${styles.hero} ${styles.orbitHero}`} aria-labelledby="hero-title">
        <div className={styles.heroStage} data-hero-stage>
          <HeroOrbit />
          <div className={styles.heroCentre} data-hero-copy>
            <p className={styles.eyebrow}>MAKE ROOM FOR THE CELEBRATION</p>
            <h1 id="hero-title">Your Next Event,<br /><span>Seamlessly Planned.</span></h1>
            <p className={styles.heroDescription}>NXTEVNT brings the planner, the client, the vendors and the guests into one organised space, so the plan lives in one place and everyone works from it.</p>
            <div className={styles.actions}><Link href="/signup" className={styles.button}>Start planning</Link><a href="#event-journey" className={styles.heroLink}>See how it works <span aria-hidden="true">↗</span></a></div>
            <span className={styles.heroNote}>Add your first lead for free.</span>
          </div>
          <a href="#celebration" className={styles.exploreFilm}>A plan for moments like these <span aria-hidden="true">↓</span></a>
        </div>
        <div id="celebration" className={styles.filmSequence}>
          <div className={styles.heroFilm} data-film-expand><HeroVideo /><div className={styles.filmCaption}><span>THE PEOPLE. THE DETAILS. THE DAY.</span><p>This is what<br />it’s all for.</p></div></div>
        </div>
      </section>

      <section id="planners" className={`${styles.roleSection} ${styles.planner}`} aria-labelledby="planner-title">
        <div className={styles.sectionHeading}><p className={styles.eyebrow}>FOR PLANNERS</p><span>From enquiry to event day</span></div>
        <div className={styles.split}>
          <div className={styles.roleCopy} data-reveal><h2 id="planner-title">More events.<br />A clearer plan.</h2><p>Know what’s due, who’s responsible and what’s left to pay.</p><FeatureList items={["Leads and proposals", "Budgets and vendor payments", "Guest lists, tasks and timelines"]} /><Link href="/signup" className={styles.button}>Plan with NXTEVNT</Link><p className={styles.smallNote}>Start with a free lead. Use a credit when your client books.</p></div>
          <div className={styles.plannerScreen} data-reveal="media"><RoleExperience kind="planner" /></div>
        </div>
      </section>

      <section id="clients" className={`${styles.roleSection} ${styles.client}`} aria-labelledby="client-title">
        <div className={styles.sectionHeading}><p className={styles.eyebrow}>FOR CLIENTS</p><span>Your event, your choices</span></div>
        <div className={styles.split}>
          <div className={styles.roleCopy} data-reveal><h2 id="client-title">See the plans.<br />Make it yours.</h2><p>Review the ideas, confirm your choices and stay close to your planner.</p><FeatureList items={["Comment on shared mood boards", "Approve decisions", "Control access to your guest list"]} /><Link href="/signup" className={styles.button}>Plan your event</Link></div>
          <div className={styles.clientScreen} data-reveal="media"><RoleExperience kind="client" /></div>
        </div>
      </section>

      <section id="vendors" className={`${styles.roleSection} ${styles.vendor}`} aria-labelledby="vendor-title">
        <div className={styles.sectionHeading}><p className={styles.eyebrow}>FOR VENDORS</p><span>Let your work speak</span></div>
        <div className={styles.split}>
          <div className={styles.vendorScreen} data-reveal="media"><RoleExperience kind="vendor" /></div>
          <div className={styles.roleCopy} data-reveal><h2 id="vendor-title">Your work.<br />Their next event.</h2><p>Show what you offer. Give planners the details they need to request a quote.</p><FeatureList items={["A profile with your services and gallery", "Quote requests tied to an event", "A profile link you can share"]} /><Link href="/signup" className={styles.button}>Join as a vendor</Link></div>
        </div>
      </section>

      <section id="guests" className={`${styles.roleSection} ${styles.guest}`} aria-labelledby="guest-title">
        <div className={styles.sectionHeading}><p className={styles.eyebrow}>THE GUEST WEBSITE</p><span>You’re invited</span></div>
        <div className={styles.split}>
          <div className={styles.roleCopy} data-reveal><h2 id="guest-title">Open your invite.<br />We’ll see you there.</h2><p>RSVP from your invitation link. Find the details you need for the day.</p><FeatureList items={["Reply from your phone", "Share dietary needs", "No account needed"]} /><a href="#guest-help" className={styles.lightButton}>Have an invitation?</a></div>
          <div className={styles.guestVisual} data-reveal="media"><RoleExperience kind="guest" /></div>
        </div>
        <aside id="guest-help" className={styles.guestHelp}><h3>Looking for your event?</h3><p>Open the invitation link sent by your host. If you can’t find it, ask them to resend it.</p></aside>
      </section>

      <section id="event-journey" className={styles.eventJourney} aria-labelledby="journey-title">
        <header className={styles.journeyIntro} data-reveal>
          <h2 id="journey-title">How to run<br /> an event.</h2>
          <p>Follow a Lagos wedding from the first brief to the guest check-in and final review. Choose any step to try it.</p>
        </header>
        <EventJourney />
      </section>

      <section id="nimi" className={styles.nimi} data-ambient>
        <div className={styles.ambientGlow} aria-hidden="true" />
        <div className={styles.nimiInner}><div className={styles.roleCopy} data-reveal><p className={styles.eyebrow}>MEET NIMI</p><h2>A little help<br />with the planning.</h2><p>Your AI planning assistant. Try an example brief, checklist or venue question.</p><span className={styles.comingSoon}>In development</span></div><NimiPreview /></div>
      </section>

      <section id="pricing" className={styles.pricing}>
        <div className={styles.pricingIntro}><p className={styles.eyebrow}>PRICING</p><h2>Start with a lead.<br />Pay when it’s an event.</h2><p>Choose what each event needs.</p></div>
        <div className={styles.priceCards}>
          <article className={styles.priceCard} data-reveal><p>Prospect</p><h3>Free</h3><span>While you’re working on the booking</span><FeatureList items={["Lead details and follow-ups", "Notes and one questionnaire", "Proposals and invoices"]} /><Link href="/signup" className={styles.quietButton}>Add your first lead</Link></article>
          <article className={styles.priceCard} data-reveal><p>Standard</p><h3>1 credit</h3><span>Per event</span><FeatureList items={["Budget, tasks and timeline", "Guests, invitations and check-in", "Mood board and event files"]} /><Link href="/signup" className={styles.button}>Start a Standard event</Link></article>
          <article className={`${styles.priceCard} ${styles.premiumPrice}`} data-reveal><p>Premium</p><h3>2 credits</h3><span>Per event</span><FeatureList items={["Everything in Standard", "More proposals and questionnaires", "Six mood boards and 2 GB storage", "Control room and extra event tabs"]} /><Link href="/signup" className={styles.quietButton}>Plan with Premium</Link></article>
        </div>
        <div className={styles.creditNote}><p>One credit is ₦{creditPacks[0].price.toLocaleString("en-NG")}. Packs are available in your workspace.</p><span>Upgrade Standard to Premium with 1 extra credit.</span></div>
      </section>

      <section id="testimonials" className={styles.testimonials}>
        <header className={styles.testimonialIntro} data-reveal><p className={styles.eyebrow}>THE PEOPLE BEHIND THE DAY</p><h2>Good planning is shared.</h2><p>Sample quotes for design review. Approved customer stories will go here.</p></header>
        <div data-reveal="media"><LandingTestimonials /></div>
      </section>

      <section id="questions" className={styles.questions}><LandingFaq /></section>

      <section className={styles.finalCta} data-ambient aria-labelledby="cta-title">
        <div className={styles.ctaInvitation}>
          <div className={styles.ctaPhoto}><Image data-cta-photo src="/images/auth/nigerian-wedding-party.jpg" alt="Guests dancing and celebrating at a Nigerian wedding" fill sizes="(max-width: 760px) 100vw, 55vw" /></div>
          <div className={styles.ctaContent} data-reveal><p className={styles.eyebrow}>YOUR NEXT EVENT</p><h2 id="cta-title">An event in mind?<br /><span>Let’s make<br />it happen.</span></h2><p>A place for the plan.<br />More room for the celebration.</p><div className={styles.ctaActions}><Link href="/signup" className={styles.lightButton}>Start planning for free</Link><a href="#event-journey" className={styles.heroLink}>See how it works</a></div><span>Add your first lead. No event credit needed.</span></div>
          <div className={styles.ctaPhotoCaption} aria-hidden="true"><span>THE PLAN IS FOR MOMENTS LIKE THESE.</span><span>NXTEVNT</span></div>
        </div>
      </section>
    </main>

    <footer id="footer" className={styles.footer} data-footer>
      <div className={styles.footerCard}>
        <div className={styles.footerMain}><div className={styles.footerBrand}><Wordmark /><p>Good plans.<br />Great gatherings.</p><span>For everyone behind the day.</span></div><div className={styles.footerLinks}>
          <div><h3>Made for you</h3>{audiences.map(audience => <a key={audience.id} href={`#${audience.id}`}>{audience.name}</a>)}</div>
          <div><h3>Get to know us</h3><a href="#event-journey">How it works</a><a href="#nimi">Meet Nimi</a><a href="#pricing">Pricing</a><a href="#questions">FAQs</a></div>
          <div><h3>Come on in</h3><Link href="/signup">Create an account</Link><Link href="/login">Log in</Link><a href="#guest-help">Find your invitation</a></div>
        </div></div>
        <div className={styles.footerSignoff}><div><span>THE DETAILS MAKE THE DAY.</span><p>See you at the next one.</p></div></div>
      </div>
      <EventFooterScene />
      <div className={styles.footerBase}>
        <div className={styles.footerBottom}><span>© NXTEVNT</span><a href="#main">Back to top ↑</a></div>
      </div>
    </footer>

  </div>;
}
