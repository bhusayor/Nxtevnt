"use client";
import { Input } from "@/components/ui/input";


import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Download, Plus } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { LandingFaq } from "./landing-faq";
import { PublicPageShell } from "./public-page-shell";
import { SaveStartingBudget } from "./save-starting-budget";
import { budgetCsv, startingBudgetCsv, type StartingBudget } from "@/lib/starting-budget";
import {
  cityOptions, comparisonLines, costStyles, estimateEventCost, eventTypeOptions, formatCostRange,
  type CostCity, type CostEventType, type CostRange, type CostStyle,
} from "./public-cost-estimate";
import landing from "./landing.module.css";
import shared from "./public-pages.module.css";
import styles from "./cost-guide-page.module.css";

const levels = Object.keys(costStyles) as CostStyle[];
const minGuests = 50;
const maxGuests = 1000;
const guestStep = 25;
const money = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
const midpoint = ({ low, high }: CostRange) => Math.round((low + high) / 2);
const planningGroup = "Planning & contingency";

export function CostGuidePage() {
  const [guests, setGuests] = useState(300);
  const [eventType, setEventType] = useState<CostEventType>("Wedding");
  const [city, setCity] = useState<CostCity>("Lagos");
  const [level, setLevel] = useState<CostStyle>("Premium");
  const [comparison, setComparison] = useState<CostStyle | null>(null);
  const [budget, setBudget] = useState("");
  const [overrides, setOverrides] = useState<Record<string, number>>({});
  const worksheet = useRef<HTMLDetailsElement>(null);
  const estimates = levels.map(style => ({ style, ...estimateEventCost(guests, eventType, city, style) }));
  const estimate = estimates.find(item => item.style === level) ?? estimates[0];
  const comparisonLevel = comparison ?? level;
  const guestCount = `${guests.toLocaleString("en-NG")} guests`;
  const scenario = `${eventType} in ${city} · ${guestCount}`;
  const startingBudget: StartingBudget = {
    eventType, city, level, guests, low: estimate.low, high: estimate.high,
    lines: estimate.groups.flatMap(group => group.items.map(item => ({
      group: group.name, name: item.name, amount: midpoint(item), low: item.low, high: item.high,
      notes: `Illustrative ${level.toLowerCase()} estimate. ${scenario}`,
    }))),
  };
  const worksheetRows = [
    ...estimate.groups.map(group => ({ name: group.name, amount: overrides[group.name] ?? midpoint(group) })),
    { name: planningGroup, amount: overrides[planningGroup] ?? 0 },
  ];
  const total = worksheetRows.reduce((sum, item) => sum + item.amount, 0);
  const remaining = Number(budget) - total;
  const hasBudget = budget !== "";
  const worksheetCsv = budgetCsv(worksheetRows.map(item => [item.name, item.name, item.amount, "", "", `Starting budget. ${scenario}`]));

  return <PublicPageShell currentPage="cost-guide">
    <section className={styles.hero} aria-labelledby="cost-guide-title">
      <Image src="/images/design-system/event-garden-reception.png" alt="" fill sizes="(max-width: 760px) 100vw, 1240px" priority />
      <div className={styles.heroInner}>
        <p className={styles.heroLabel}>EVENT COST GUIDE</p>
        <h1 id="cost-guide-title">How much does an event cost in Nigeria?</h1>
        <p>Get a starting range for your event and see how it changes with your city, service level and guest count.</p>
        <a href="#cost-estimate" className={styles.heroLink}>Estimate your costs <ArrowDown aria-hidden="true" /></a>
      </div>
    </section>

    <div className={styles.container}>
      <section id="cost-estimate" className={styles.estimator} aria-labelledby="estimate-title">
        <div className={styles.estimatorHeading}>
          <h2 id="estimate-title">Your event estimate</h2>
          <p>Set your event details to see an illustrative budget range.</p>
        </div>
        <div className={styles.inputs}>
          <Select label="Event type" value={eventType} options={eventTypeOptions} onValueChange={value => setEventType(value as CostEventType)} className={shared.costSelect} contentClassName={shared.costSelectMenu} />
          <Select label="City" value={city} options={cityOptions} onValueChange={value => setCity(value as CostCity)} className={shared.costSelect} contentClassName={shared.costSelectMenu} />
          <fieldset className={styles.levelField}>
            <legend>Service level</legend>
            <div className={styles.levelChoices}>
              {levels.map(style => <button key={style} type="button" aria-pressed={level === style} onClick={() => { setLevel(style); setComparison(null); }}>{style}</button>)}
            </div>
          </fieldset>
          <div className={styles.guestField}>
            <label htmlFor="cost-guide-guests">Guests <strong>{guests.toLocaleString("en-NG")}</strong></label>
            <input id="cost-guide-guests" type="range" min={minGuests} max={maxGuests} step={guestStep} value={guests} onChange={event => setGuests(Number(event.target.value))} />
            <div aria-hidden="true"><span>50</span><span>1,000</span></div>
          </div>
        </div>

        <div className={styles.estimateBody}>
          <div className={styles.result}>
            <div role="status">
              <span className={styles.resultLabel}>Estimated total</span>
              <p className={styles.range}>{formatCostRange(estimate)}</p>
              <p className={styles.scenario}>{level} · {scenario}</p>
            </div>
          </div>
          <div className={styles.breakdown}>
            <h3>Where the money goes</h3>
            <dl>
              {estimate.groups.map(group => <div className={styles.breakdownRow} key={group.name}>
                <dt>{group.name}</dt>
                <dd className={styles.bar} aria-hidden="true"><span style={{ width: `${100 * group.high / estimate.high}%` }} /></dd>
                <dd className={styles.breakdownAmount}>{formatCostRange(group)}</dd>
              </div>)}
            </dl>
          </div>
        </div>
        <div className={styles.estimateCtas}>
          <SaveStartingBudget budget={startingBudget} />
          <Link className={styles.findPlanner} href={`/directory?type=planners&level=${level.toLowerCase()}#directory-results`}>
            Find a planner at this level
          </Link>
        </div>
        <div className={styles.estimateActions}>
          <a href="#budget-worksheet" onClick={() => { if (worksheet.current) worksheet.current.open = true; }}>Edit the starting budget <ArrowDown aria-hidden="true" /></a>
          <a href={startingBudgetCsv(startingBudget)} download="nxtevnt-starting-budget.csv">Download CSV <Download aria-hidden="true" /></a>
        </div>
      </section>

      <section id="compare-levels" className={styles.comparison} aria-labelledby="compare-title">
        <header className={styles.sectionHeading}>
          <div>
            <p className={styles.comparisonLabel}>Compare the levels</p>
            <h2 id="compare-title">What you get at each level</h2>
            <p><span className={styles.pgBadge}>PG</span> costs scale with your guest count. The table shows the total for your event.</p>
          </div>
          <a href="#cost-estimate" className={styles.scenarioLink}>{guestCount} <ArrowUpRight aria-hidden="true" /></a>
        </header>
        <div className={`${styles.levelChoices} ${styles.mobileLevels}`} role="group" aria-label="Level to compare">
          {levels.map(style => <button key={style} type="button" aria-pressed={comparisonLevel === style} onClick={() => setComparison(style)}>{style}</button>)}
        </div>
        <table className={styles.comparisonTable} aria-labelledby="compare-title">
          <thead>
            <tr>
              <th scope="col" className={styles.categoryColumn}><span className="sr-only">Cost category</span></th>
              {estimates.map(item => <th key={item.style} scope="col" data-current={comparisonLevel === item.style} data-estimate-level={level === item.style}>
                {item.style}
                {level === item.style && <><span className={styles.activeDot} aria-hidden="true" /><span className="sr-only"> (in your estimate)</span></>}
              </th>)}
            </tr>
          </thead>
          {estimate.groups.map((group, index) => <tbody key={group.name}>
            <tr>
              <th scope="rowgroup" rowSpan={2}>{group.name}</th>
              {estimates.map(item => <td key={item.style} data-current={comparisonLevel === item.style} data-estimate-level={level === item.style}>
                <ul className={styles.comparisonLines}>
                  {item.groups[index].items.flatMap(line => comparisonLines(line, item.style)).map(line => <li key={line.name} className={styles.lineItem}>
                    <span>{line.name}{line.perGuest && <> <abbr className={styles.pgBadge} title="Scales with guests">PG</abbr></>}</span>
                    <strong>{formatCostRange(line)}</strong>
                  </li>)}
                </ul>
              </td>)}
            </tr>
            <tr>
              {estimates.map(item => <td className={styles.subtotal} key={item.style} data-current={comparisonLevel === item.style} data-estimate-level={level === item.style}>
                <span>Subtotal <strong>{formatCostRange(item.groups[index])}</strong></span>
              </td>)}
            </tr>
          </tbody>)}
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              {estimates.map(item => <td key={item.style} data-current={comparisonLevel === item.style} data-estimate-level={level === item.style}>
                {formatCostRange(item)}
              </td>)}
            </tr>
          </tfoot>
        </table>
      </section>

      <details id="budget-worksheet" ref={worksheet} className={styles.worksheet}>
        <summary><span><strong>Edit a starting budget</strong><small>Replace example amounts with quotes as they come in.</small></span><Plus aria-hidden="true" /></summary>
        <div className={styles.worksheetBody}>
          <label className={styles.budgetTarget}>Your total budget (₦)
            <Input type="number" min={0} step={1000} value={budget} placeholder="Enter a target" onChange={event => setBudget(event.target.value === "" ? "" : String(Math.max(0, Number(event.target.value) || 0)))} />
          </label>
          <div className={styles.budgetRows}>
            {worksheetRows.map(item => <label key={item.name}><span>{item.name}</span>
              <Input aria-label={`${item.name} estimate`} type="number" min={0} step={1000} value={item.amount} onChange={event => setOverrides(current => ({ ...current, [item.name]: Math.max(0, Number(event.target.value) || 0) }))} />
            </label>)}
          </div>
          <div className={styles.worksheetTotals} aria-live="polite">
            <div><span>Planned total</span><strong>{money.format(total)}</strong></div>
            {hasBudget && <div data-over={remaining < 0}><span>{remaining < 0 ? "Over your budget" : "Left to allocate"}</span><strong>{money.format(Math.abs(remaining))}</strong></div>}
          </div>
          <div className={styles.worksheetActions}>
            <a className={landing.button} href={worksheetCsv} download="nxtevnt-budget-worksheet.csv">Download worksheet</a>
            {Object.keys(overrides).length > 0 && <button type="button" onClick={() => setOverrides({})}>Reset to estimates</button>}
          </div>
        </div>
      </details>

      <section id="questions" className={styles.faq} aria-label="Cost guide FAQs">
        <LandingFaq page="cost-guide" />
      </section>
      <section className={styles.nextStep}>
        <div><h2>Ready to get quotes?</h2><p>Find a planner or vendor for your event.</p></div>
        <Link href="/directory" className={landing.button}>Browse the directory <ArrowUpRight aria-hidden="true" /></Link>
      </section>
    </div>
  </PublicPageShell>;
}
