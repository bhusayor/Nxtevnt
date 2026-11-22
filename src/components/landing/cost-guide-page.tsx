"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PublicPageShell } from "./public-page-shell";
import landing from "./landing.module.css";
import styles from "./public-pages.module.css";

const categories = [
  { name: "Venue & rentals", image: "/images/auth/gala-dinner.jpg", alt: "A reception venue with tables and lighting", detail: "Start with the space, then check what comes with it.", includes: ["Venue hire and access hours", "Tables, chairs and linen", "Power, cleaning and security"], ask: "Does the price include setup and pack-down time?", amount: 1500000 },
  { name: "Food & drinks", image: "/images/vendors/catering.jpg", alt: "Food prepared for an event", detail: "Guest count and service style shape the quote.", includes: ["Menu and dietary requirements", "Drinks, ice and glassware", "Service staff and equipment"], ask: "What changes if the final guest count goes up or down?", amount: 1500000 },
  { name: "Design & styling", image: "/images/auth/nigerian-traditional-wedding.jpg", alt: "Wedding décor at a traditional celebration", detail: "Decide which spaces and details matter most to you.", includes: ["Flowers and centrepieces", "Stage, backdrop and lighting", "Signs, stationery and installation"], ask: "Which pieces are hired, and what needs to be returned?", amount: 600000 },
  { name: "People & production", image: "/images/auth/live-concert.jpg", alt: "Lighting and production at a live event", detail: "Agree on the people, equipment and hours you need.", includes: ["Photography and video", "MC, music and entertainment", "Sound equipment and technical crew"], ask: "Are travel, overtime and final deliverables included?", amount: 600000 },
  { name: "Guest arrangements", image: "/images/auth/nigerian-wedding-party.jpg", alt: "Guests celebrating together", detail: "Make it easy for people to arrive and enjoy the day.", includes: ["Invitations and guest communication", "Transport and accommodation", "Ushers and check-in support"], ask: "Which costs will the host cover, and which will guests pay?", amount: 300000 },
  { name: "Planning & contingency", image: "/images/landing/audiences/planner.webp", alt: "Coordinators preparing for an event", detail: "Include the planning work and leave room for changes.", includes: ["Your planner’s agreed fee", "Day-of coordination", "A reserve for agreed changes"], ask: "What is included in the fee, and how are extra requests approved?", amount: 500000 },
];
const money = (value: number) => `₦${value.toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;

export function CostGuidePage() {
  const [selected, setSelected] = useState(0);
  const [budget, setBudget] = useState(5000000);
  const [guests, setGuests] = useState(250);
  const [amounts, setAmounts] = useState(categories.map(category => category.amount));
  const category = categories[selected];
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  const remaining = budget - total;
  return <PublicPageShell currentPage="cost-guide">
    <section className={styles.costHero}><div><p className={styles.eyebrow}>THE EVENT COST GUIDE</p><h1>A clearer budget.<br /><span>A better starting point.</span></h1><p>Know what to include, what to ask and where your money goes.</p><a href="#budget-worksheet" className={landing.button}>Try the budget worksheet</a></div><div className={styles.costHeroPhoto}><Image src="/images/auth/gala-dinner.jpg" alt="A reception table set with flowers, glassware and candles" fill sizes="(max-width: 760px) 90vw, 500px" priority /><span>A GOOD PLAN STARTS WITH THE DETAILS.</span></div></section>
    <section className={styles.costCategories} aria-labelledby="costs-title"><div className={styles.sectionTop}><div><p className={styles.eyebrow}>LOOK BEYOND THE HEADLINE PRICE</p><h2 id="costs-title">What goes into an event?</h2></div><p>Explore each part before you request quotes.</p></div>
      <div className={styles.categoryLayout}><div className={styles.categoryNav} aria-label="Event cost categories">{categories.map((item,index) => <button key={item.name} type="button" aria-pressed={selected === index} aria-controls="category-detail" onClick={() => setSelected(index)}>{item.name}<span aria-hidden="true">↗</span></button>)}</div><article id="category-detail" className={styles.categoryDetail} key={selected}><div className={styles.categoryPhoto}><Image src={category.image} alt={category.alt} fill sizes="(max-width: 760px) 90vw, 300px" /></div><div className={styles.categoryCopy}><h3>{category.name}</h3><p>{category.detail}</p><ul>{category.includes.map(item => <li key={item}>{item}</li>)}</ul><aside><span>ASK BEFORE YOU BOOK</span><p>{category.ask}</p></aside></div></article></div>
    </section>
    <section id="budget-worksheet" className={styles.worksheetSection} aria-labelledby="worksheet-title"><div className={styles.worksheetIntro}><p className={styles.eyebrow}>MAKE THE NUMBERS YOURS</p><h2 id="worksheet-title">Put a number<br />to your plan.</h2><p>Try your own figures and see what’s left. Replace the example amounts with the quotes you receive.</p><span className={styles.previewNote}>Example amounts · not market rates</span><Link href="/directory" className={styles.textLink}>Find planners and vendors ↗</Link></div>
      <div className={styles.worksheet}><div className={styles.worksheetInputs}><label>Your total budget (₦)<input type="number" min="0" step="1000" value={budget} onChange={event => setBudget(Math.max(0, Number(event.target.value) || 0))} /></label><label>Guest count<input type="number" min="1" step="1" value={guests} onChange={event => setGuests(Math.max(1, Math.floor(Number(event.target.value) || 1)))} /></label></div><div className={styles.budgetRows}>{categories.map((item,index) => <label key={item.name}><span>{item.name}</span><span>₦<input aria-label={`${item.name} estimate`} type="number" min="0" step="1000" value={amounts[index]} onChange={event => setAmounts(current => current.map((amount,i) => i === index ? Math.max(0, Number(event.target.value) || 0) : amount))} /></span></label>)}</div><div className={styles.budgetSummary} aria-live="polite"><div><span>Planned total</span><strong>{money(total)}</strong></div><div data-over={remaining < 0}><span>{remaining < 0 ? "Over your budget" : "Left to allocate"}</span><strong>{money(Math.abs(remaining))}</strong></div></div><p className={styles.perGuest}>{money(total / guests)} per guest across the whole plan.</p><p className={styles.worksheetNote}>This worksheet stays on this page. Your event budget is saved in your workspace.</p></div>
    </section>
    <section className={styles.quoteChecklist}><div><p className={styles.eyebrow}>BEFORE YOU SAY YES</p><h2>Compare the details,<br />as well as the price.</h2></div><div>{[["What’s included?", "Ask for a clear scope, quantities, hours and exclusions."], ["When is payment due?", "Confirm the deposit, instalments and final payment date."], ["What if plans change?", "Check cancellation, guest count changes and extra charges."]].map(([title,detail]) => <article key={title}><h3>{title}</h3><p>{detail}</p></article>)}</div></section>
    <section className={styles.bottomCta}><div><p className={styles.eyebrow}>FROM ESTIMATES TO A WORKING PLAN</p><h2>Keep every cost connected.</h2><p>Manage quotes, payment dates and your event budget in one place.</p></div><Link href="/signup" className={landing.button}>Start your event plan</Link></section>
  </PublicPageShell>;
}
