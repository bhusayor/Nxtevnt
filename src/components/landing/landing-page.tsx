"use client";

import Link from "next/link";
import { useRef } from "react";
import { BrandMark } from "@/components/nextevnt/brand-logo";
import { HomepageBlog } from "./blog";
import styles from "./landing.module.css";
import { EventFooterScene } from "./event-footer-scene";
import { LandingHero } from "./landing-hero";
import { SharedEventPreview } from "./shared-event-preview";
import { LandingNavigation } from "./landing-navigation";
import { HomepageRoles, HomepageJourney, HomepageGuestWebsite, HomepageDiscovery, HomepagePricing } from "./homepage-sections";
import { NimiPreview } from "./nimi-preview";
import { LandingFaq } from "./landing-faq";
import { useLandingMotion } from "./use-landing-motion";

const audiences = [
  { id: "planners", name: "Planners" },
  { id: "clients", name: "Clients" },
  { id: "vendors", name: "Vendors" },
  { id: "guests", name: "Guest website" },
];


function Wordmark() {
  return <Link href="/" aria-label="NXTEVNT home" className={styles.wordmark}><BrandMark />NXTEVNT</Link>;
}

export function LandingPage() {
  const page = useRef<HTMLDivElement>(null);
  useLandingMotion(page, false);


  return <div ref={page} className={styles.page}>
    <a href="#main" className={styles.skip}>Skip to content</a>
    <LandingNavigation brand={<Wordmark />} />

    <main id="main">
      <LandingHero />
      <SharedEventPreview />

      <HomepageRoles />
      <HomepageJourney />
      <NimiPreview />
      <HomepageGuestWebsite />
      <HomepageDiscovery />
      <HomepagePricing />
      <section id="questions" className={styles.questions}><LandingFaq /></section>
      <HomepageBlog />
    </main>

    <footer id="footer" className={styles.footer} data-footer>
      <div className={styles.footerCard}>
        <div className={styles.footerMain}><div className={styles.footerBrand}><Wordmark /><p>Good plans.<br />Great gatherings.</p><span>For everyone behind the day.</span></div><div className={styles.footerLinks}>
          <div><h3>Made for you</h3>{audiences.map(audience => <a key={audience.id} href={`#${audience.id}`}>{audience.name}</a>)}</div>
          <div><h3>Get to know us</h3><a href="#event-journey">How it works</a><a href="#nimi">Meet Nimi</a><a href="#pricing">Pricing</a><a href="#questions">FAQs</a><Link href="/directory">Directory</Link><Link href="/cost-guide">Cost guide</Link></div>
          <div><h3>Come on in</h3><Link href="/signup">Create an account</Link><Link href="/login">Log in</Link><a href="#guest-help">Find your invitation</a><Link href="/contact">Contact &amp; help</Link></div>
        </div></div>
        <section className={styles.footerSignoff} aria-labelledby="footer-cta-title">
          <p>Less chasing. More celebrating.</p>
          <h2 id="footer-cta-title">Your next event starts here.</h2>
          <div className={styles.footerActions}>
            <a href="https://app.thenxtevnt.com/signup" className={styles.button}>Start planning free</a>
            <a href="https://id-preview--6a02eda3-f6ea-4db7-a075-98e3b9092f30.lovable.app/directory" className={styles.quietButton}>Find a planner or vendor</a>
          </div>
        </section>
      </div>
      <EventFooterScene />
      <div className={styles.footerBase}>
        <div className={styles.footerBottom}><span>© NXTEVNT</span><nav aria-label="Legal"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/cookies">Cookies</Link><Link href="/beta">Beta terms</Link></nav><a href="#main">Back to top ↑</a></div>
      </div>
    </footer>

  </div>;
}
