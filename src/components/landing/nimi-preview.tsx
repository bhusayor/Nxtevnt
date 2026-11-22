"use client";

import { useState } from "react";
import { BrandMark } from "@/components/nextevnt/brand-logo";
import styles from "./landing.module.css";

const examples = [
  { prompt: "Help me brief the caterer", answer: "Start with the guest count, service times and dietary needs. Then confirm the menu, staffing and what the quote includes.", list: ["Guest count and dietary needs", "Menu and service times", "Staffing, equipment and total cost"] },
  { prompt: "What should I check at the venue?", answer: "Walk through the spaces your guests and vendors will use. Check these with the venue manager.", list: ["Setup access and finish times", "Power supply and backup", "Parking, toilets and step-free access"] },
  { prompt: "Help me plan guest arrival", answer: "Give the arrival team a clear setup and one person to call when a guest needs help.", list: ["Check-in desk and guest list", "Queue, signs and ushers", "A contact for guest queries"] },
];

export function NimiPreview() {
  const [selected, setSelected] = useState(0);
  const example = examples[selected];
  return <div className={styles.nimiChat} data-reveal="media">
    <header><span className={styles.nimiAvatar}><BrandMark /></span><div><strong>Nimi</strong><p>AI planning assistant</p></div><span className={styles.previewLabel}>Preview</span></header>
    <div className={styles.promptOptions} aria-label="Try an example question">{examples.map((item, index) => <button type="button" key={item.prompt} onClick={() => setSelected(index)} aria-pressed={selected === index}>{item.prompt}</button>)}</div>
    <div className={styles.nimiAnswer} aria-live="polite"><p>{example.answer}</p><ul>{example.list.map(item => <li key={item}>{item}</li>)}</ul></div>
    <p className={styles.exampleNote}>Example conversation · Nimi is coming soon.</p>
  </div>;
}
