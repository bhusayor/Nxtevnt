"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Check, Clock3, Ticket } from "@/components/ui/icons";
import { demoPricing, formatCreditPrice } from "./public-demo-pricing";
import landing from "./landing.module.css";
import styles from "./pricing-page.module.css";

type Bundle = (typeof demoPricing.bundles)[number];

export function PricingBundles() {
  const groupId = useId();
  const [selected, setSelected] = useState<Bundle | null>(null);

  return <>
    <fieldset className={styles.bundleChoices} aria-describedby="credit-price-note">
      <legend className="sr-only">Select a credit bundle</legend>
      <div className={styles.bundleGrid}>
        {demoPricing.bundles.map(bundle => {
          const checked = selected?.credits === bundle.credits;
          const id = `${groupId}-${bundle.credits}`;
          return <label key={bundle.name} className={styles.bundleCard} data-selected={checked}>
            <input type="radio" name={groupId} value={bundle.credits} checked={checked} onChange={() => setSelected(bundle)} className="sr-only"
              aria-labelledby={`${id}-name`} aria-describedby={`${id}-count ${id}-cost`} />
            <span className={styles.bundleTop}>
              <span className={styles.ticketIcon}><Ticket size={20} aria-hidden="true" /></span>
              {bundle.credits === 10 && <span className={styles.valueLabel}>Lowest per credit</span>}
            </span>
            <span id={`${id}-name`} className={styles.bundleName}>{bundle.name}</span>
            <span id={`${id}-count`} className={styles.bundleCount}>{bundle.credits} {bundle.credits === 1 ? "credit" : "credits"}</span>
            <span id={`${id}-cost`} className={styles.bundlePrices}>
              <del><span className="sr-only">Regular price </span>{formatCreditPrice(bundle.regularPrice)}</del>
              <span className={styles.promoPrice}><strong>{formatCreditPrice(bundle.price)}</strong><span>Promo</span></span>
              <span className={styles.unitPrice}>{formatCreditPrice(bundle.price / bundle.credits)} per credit</span>
            </span>
            <span className={styles.selectBundle} aria-hidden="true">{checked ? <><Check size={16} /> Selected</> : "Select bundle"}</span>
          </label>;
        })}
      </div>
    </fieldset>
    <div className={styles.bundleNotes}>
      <p><Clock3 size={16} aria-hidden="true" /> Credits last 12 months.</p>
      <p id="credit-price-note">Example promotional prices in Nigerian naira.</p>
    </div>
    <div aria-live="polite">
      {selected && <div className={styles.bundleReview}>
        <div>
          <strong>{selected.name}</strong>
          <p>{`${selected.credits} ${selected.credits === 1 ? "credit" : "credits"} · ${formatCreditPrice(selected.price)} at the example promo rate`}</p>
        </div>
        <Link href="/signup" className={landing.button}>Create a planner account</Link>
      </div>}
    </div>
  </>;
}
