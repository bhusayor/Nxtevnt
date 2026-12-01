import Link from "next/link";
import type { ReactNode } from "react";
import { Check } from "@/components/ui/icons";
import styles from "./homepage-sections.module.css";
import { demoPricing } from "./public-demo-pricing";

export function PricingPlans({ plannerAction, reveal }: { plannerAction: ReactNode; reveal?: boolean }) {
  return <div className={styles.priceGrid}>
    {demoPricing.plans.map(plan => <article key={plan.name} className={styles.priceCard} data-featured={plan.name === "Planners"} data-reveal={reveal || undefined}>
      <p className={styles.eyebrow}>{plan.name}</p>
      <h3>{plan.price}</h3>
      <p className={styles.priceCaption}>{plan.caption}</p>
      <ul>{plan.features.map(feature => <li key={feature}><Check size={16} aria-hidden="true" />{feature}</li>)}</ul>
      <p className={styles.planNote}>{plan.note}</p>
      {plan.name === "Planners"
        ? plannerAction
        : <Link href="/signup" className={styles.secondary}>{plan.action}</Link>}
    </article>)}
  </div>;
}
