import Link from "next/link";
import { ArrowDown, Check, MessageSquareText, Star, Store } from "@/components/ui/icons";
import { LandingFaq } from "./landing-faq";
import { PricingBundles } from "./pricing-bundles";
import { PublicPageShell } from "./public-page-shell";
import landing from "./landing.module.css";
import styles from "./pricing-page.module.css";

const roles = [
  { id: "pricing-planners", label: "Planners", detail: "Credits for booked events" },
  { id: "pricing-clients", label: "Clients", detail: "Free Standard events" },
  { id: "pricing-vendors", label: "Vendors", detail: "Free business listing" },
];

export function PricingPage() {
  return <PublicPageShell currentPage="pricing">
    <div className={styles.container}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Pricing</p>
        <h1>Free to join.<br />Pay per event.</h1>
        <p>Clients can plan a Standard event for free. Planners use a credit when a client books and the lead becomes an event.</p>
      </header>

      <nav className={styles.roleNav} aria-label="Pricing by role">
        {roles.map(role => <a key={role.id} href={`#${role.id}`}>
          <span><strong>{role.label}</strong><small>{role.detail}</small></span>
          <ArrowDown size={16} aria-hidden="true" />
        </a>)}
      </nav>

      <section id="pricing-planners" className={styles.planners} aria-labelledby="planners-title">
        <header className={styles.sectionHeading}>
          <div><p className={styles.eyebrow}>Planners</p><h2 id="planners-title">Use a credit when the client books</h2></div>
          <p>Send unlimited proposals for free. Use 1 credit for a Standard event or 2 for Premium.</p>
        </header>

        <section id="credit-bundles" aria-label="Planner credit bundles">
          <PricingBundles />
        </section>
      </section>

      <section id="pricing-clients" className={`${styles.rolePanel} ${styles.clients}`} aria-labelledby="clients-title">
        <div>
          <p className={styles.eyebrow}>Clients</p>
          <h2 id="clients-title">Plan your Standard event for free</h2>
          <ul className={styles.featureList}>
            <li><Check size={16} aria-hidden="true" /> Event plan, budget and guest list</li>
            <li><Check size={16} aria-hidden="true" /> Guest website and registry</li>
            <li><Check size={16} aria-hidden="true" /> Work with your planner and vendors</li>
          </ul>
          <Link href="/signup" className={landing.button}>Plan my event</Link>
        </div>
        <div className={styles.roleAside}>
          <h3>Optional extras</h3>
          <dl className={styles.extras}>
            <div>
              <dt><MessageSquareText size={18} aria-hidden="true" /> Guest messaging</dt>
              <dd>Uses credits. Message allowances are to be confirmed.</dd>
            </div>
            <div>
              <dt><Star size={18} aria-hidden="true" /> Nimi planning help</dt>
              <dd>Usage limits are to be confirmed.</dd>
            </div>
          </dl>
        </div>
      </section>

      <section id="pricing-vendors" className={styles.rolePanel} aria-labelledby="vendors-title">
        <div>
          <p className={styles.eyebrow}>Vendors</p>
          <h2 id="vendors-title">List your business for free</h2>
          <p className={styles.roleDescription}>Publish your profile and rate cards, respond to quote requests, and keep track of bookings.</p>
          <Link href="/signup" className={landing.button}>List your business</Link>
        </div>
        <div className={styles.roleAside}>
          <span className={styles.asideIcon}><Store size={20} aria-hidden="true" /></span>
          <h3>Optional premium visibility</h3>
          <p>Upgrade if you’d like more visibility in the directory.</p>
        </div>
      </section>

    </div>
    <section id="questions" className={landing.questions} aria-label="Frequently asked questions">
      <LandingFaq page="pricing" />
    </section>
  </PublicPageShell>;
}
