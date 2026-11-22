"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./event-stories.module.css";

export type StoryKind = "celebration" | "planner" | "client" | "vendor" | "guest" | "budget" | "proposal" | "website" | "day" | "review";
const forest = "#254e3f", leaf = "#8b9f75", paper = "#fffdf1", orange = "#e4a06d", ink = "#345443";
const labels: Record<StoryKind,string> = {
  celebration: "An illustrated celebration: a planning book, flowers, a table set for guests and an invitation coming together.",
  planner: "An animated planning book: tasks are checked, dates connect and the event takes shape.",
  client: "An illustrated mood board with flowers, colours and a stamp for the client’s choice.",
  vendor: "A bouquet and a quote moving towards a booking, illustrated on paper.",
  guest: "An illustrated invitation opens from its envelope and receives an RSVP.",
  budget: "An illustrated budget sheet with spending bars and a stack of coins.",
  proposal: "A paper proposal with a plan, costs and a client approval stamp.",
  website: "An illustrated invitation website with event details and an RSVP button.",
  day: "An illustrated event timeline with a clock and the crew connected.",
  review: "An illustrated thank-you card and five stars for feedback after the event.",
};

function Check({ x, y, size = 24 }: { x: number; y: number; size?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size/24})`}><circle cx="12" cy="12" r="12" fill="#dfe8cb" /><path data-check d="m6 12 4 4 8-9" fill="none" stroke={forest} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></g>;
}
function Flower({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}><path d="M0 72V-2M0 40Q-41 13-29-8Q-3 3 0 40M0 50Q43 24 32 5Q2 14 0 50" fill={leaf} stroke={leaf} strokeWidth="2" /><g data-petal>{[[0,-20],[-19,-8],[19,-8],[-12,13],[12,13]].map(([cx,cy],i)=><ellipse key={i} cx={cx} cy={cy} rx="15" ry="18" transform={`rotate(${i*40} ${cx} ${cy})`} fill={i%2 ? "#f3d4bb" : "#e6b58e"} stroke="#c99571" strokeWidth="1.4" />)}<circle cy="-2" r="10" fill="#bc8751" stroke="none" /></g></g>;
}
function Person({ x, y, fill = orange, size = 1 }: { x: number; y: number; fill?: string; size?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}><circle r="25" fill="#eee7d3" /><path d="M-18 20q1-17 18-17t18 17" fill={fill} stroke="none" /><circle cy="-6" r="10" fill="#ac7b57" /><path d="M-10-8q0-15 11-11q11 2 9 14q-11-2-20-3" fill="#3b4e3b" stroke="none" /></g>;
}
function Confetti() {
  return <g fill={orange} stroke="none"><path data-confetti d="m72 60 8 17-5 2-8-17Z" /><path data-confetti d="m541 58-10 17 5 3 11-17Z" /><circle data-confetti cx="570" cy="379" r="4" fill={leaf} /><circle data-confetti cx="113" cy="414" r="4" /><path data-confetti d="m468 441 13 9-3 5-13-9Z" fill={leaf} /><path data-confetti d="m145 50 10-6 3 5-10 6Z" fill={leaf} /><path data-confetti d="M575 183q-14-13-20 0q-7 12-20 0" fill="none" stroke="#c18f58" strokeWidth="3" /></g>;
}
function Notebook({ x = 77, y = 105, scale = 1, budget = false }: { x?: number; y?: number; scale?: number; budget?: boolean }) {
  return <g data-piece transform={`translate(${x} ${y}) scale(${scale}) rotate(-8 110 135)`} className={styles.paperShadow}>
    <rect x="-9" y="12" width="225" height="276" rx="12" fill={forest} /><rect width="216" height="276" rx="10" fill={paper} stroke="#d2d7c1" strokeWidth="2" />
    <path d="M29 0v276" stroke="#e9ddc3" strokeWidth="2" /><path d="M0 46h216" stroke="#d5ddc7" strokeWidth="2" />
    <g fill={forest} stroke="none"><text x="45" y="30" fontSize="12" fontWeight="650" letterSpacing="1">{budget ? "THE BUDGET" : "THE PLAN"}</text></g>
    {budget ? <><text x="44" y="84" fill={ink} fontSize="15" fontWeight="550">Room for every detail.</text>{[0,1,2].map(i=><g key={i} transform={`translate(45 ${108+i*43})`}><path d="M0 0h126" stroke="#dfe5d0" strokeWidth="10" strokeLinecap="round" /><path data-bar d={`M0 0h${[93,62,108][i]}`} stroke={[forest,orange,leaf][i]} strokeWidth="10" strokeLinecap="round" /></g>)}<text x="44" y="253" fill="#77876a" fontSize="11">Planned · invoiced · paid</text></> : <>{["Set the date", "Find your people", "Make it yours", "Bring it together"].map((text,i)=><g key={text} transform={`translate(44 ${71+i*44})`}><Check x={0} y={-11} size={22} /><text x="33" y="5" fill={ink} fontSize="13">{text}</text><path d="M0 26h143" stroke="#e3e5d6" /></g>)}</>}
    <path d="M72-4v-10q0-9 10-9h42q10 0 10 9V9H72Z" fill="#d2b57b" stroke="#b69a65" strokeWidth="2" />
  </g>;
}
function Envelope({ x = 392, y = 184, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return <g data-piece transform={`translate(${x} ${y}) scale(${scale}) rotate(9 98 125)`} className={styles.paperShadow}>
    <path d="M0 115 100 34 200 115v145H0Z" fill="#c78659" stroke="#b47a4e" strokeWidth="2" />
    <g data-invite><rect x="19" y="10" width="162" height="207" rx="9" fill={paper} stroke="#d8d7c3" strokeWidth="2" /><path d="M42 54q59-44 116 0" fill="none" stroke="#b9c6a6" strokeWidth="2" /><text x="100" y="85" textAnchor="middle" fill={forest} fontSize="11" letterSpacing="2">YOU’RE INVITED</text><text x="100" y="121" textAnchor="middle" fill={forest} fontSize="20" fontWeight="500">Let’s celebrate.</text><path d="M66 144h68" stroke="#c3a064" strokeWidth="2" /><text x="100" y="170" textAnchor="middle" fill="#7e896f" fontSize="12">We’ll see you there.</text></g>
    <path d="M0 115 100 183 200 115v145H0Z" fill={orange} stroke="#bc8257" strokeWidth="2" /><path d="m0 260 100-77 100 77" fill="#ebb88e" stroke="#bc8257" strokeWidth="2" /><circle cx="100" cy="201" r="18" fill={forest} /><path d="m91 201 6 6 12-14" fill="none" stroke={paper} strokeWidth="2.5" strokeLinecap="round" />
  </g>;
}
function Table({ x = 337, y = 330, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return <g data-piece transform={`translate(${x} ${y}) scale(${scale})`}>
    <g fill="#8da27c" stroke="#718a65" strokeWidth="2"><rect x="-150" y="-80" width="51" height="66" rx="22" transform="rotate(-28 -125 -47)" /><rect x="102" y="-80" width="51" height="66" rx="22" transform="rotate(28 125 -47)" /><rect x="-149" y="45" width="51" height="66" rx="22" transform="rotate(28 -125 70)" /><rect x="102" y="45" width="51" height="66" rx="22" transform="rotate(-28 125 70)" /></g>
    <ellipse cy="16" rx="165" ry="104" fill="#c5ceb5" stroke="none" /><ellipse rx="165" ry="104" fill="#f6f0dc" stroke="#c4c9ad" strokeWidth="2" /><ellipse rx="151" ry="91" fill="none" stroke="#dedcc3" />
    {[[-95,-29],[96,-29],[-95,37],[96,37]].map(([cx,cy])=><g key={`${cx}:${cy}`}><ellipse cx={cx} cy={cy} rx="28" ry="19" fill={paper} stroke="#c6c9ae" strokeWidth="2" /><ellipse cx={cx} cy={cy} rx="19" ry="12" fill="none" stroke="#ddc79c" /><path d={`M${cx-38} ${cy-13}v27m4-27v27m35-27v27`} stroke="#b6ab86" strokeWidth="2" /></g>)}
    <path d="M-19 8h38l-5-46h-28Z" fill="#b8965b" stroke="none" /><Flower x={0} y={-59} scale={.66} /><path d="M-42-16v-39m-5 0h10m34 17v-20m-5 0h10" stroke="#b8a071" strokeWidth="2" /><path data-flame d="M-44-59q-4-8 2-12q6 7 1 12m29 18q-4-8 2-12q6 7 1 12" fill="#d39d59" stroke="none" />
  </g>;
}
function Clock({ x = 470, y = 112 }: { x?: number; y?: number }) {
  return <g data-piece transform={`translate(${x} ${y})`}><circle r="49" fill="#e4ab78" /><circle r="39" fill={paper} stroke="#b78a60" strokeWidth="2" /><path d="M0-31v5m31 5h-5M0 31v-5m-31-5h5" stroke="#bdc5ab" strokeWidth="2" /><g data-clock-hand><path d="M0 0v-22M0 0l17 9" stroke={forest} strokeWidth="3" strokeLinecap="round" /></g><circle r="4" fill={forest} /></g>;
}
function MoodBoard() {
  return <g data-piece transform="translate(90 72) rotate(-5 205 185)" className={styles.paperShadow}><rect width="410" height="345" rx="13" fill="#d9c6ac" stroke="#c4ad8f" strokeWidth="2" /><path d="M18 27h374v297H18Z" fill="#ede3cf" stroke="none" />
    <g transform="translate(42 50) rotate(-5 80 110)"><rect width="155" height="227" fill={paper} /><rect x="10" y="10" width="135" height="173" fill="#e7d9bc" /><path d="M38 180v-80q40-67 81 0v80" fill="#f7f1dd" stroke="#b9b59a" strokeWidth="3" /><Flower x={80} y={102} scale={.62} /><text x="77" y="208" textAnchor="middle" fill={ink} fontSize="12">The look of the day</text></g>
    <g transform="translate(218 46) rotate(5 75 90)"><rect width="138" height="175" fill={paper} /><Flower x={69} y={76} scale={.75} /><text x="69" y="155" textAnchor="middle" fill={ink} fontSize="12">A little colour</text></g>
    {[forest,orange,"#b9c7a3"].map((fill,i)=><circle key={fill} cx={241+i*44} cy="272" r="18" fill={fill} stroke={paper} strokeWidth="5" />)}<path d="m78 20 56-2-2 18-56 2m188-3 55 6-3 18-55-6" fill="#aebc9399" stroke="none" />
  </g>;
}
function Approval({ text = "YOUR CHOICE" }: { text?: string }) {
  return <g data-stamp transform="translate(423 392) rotate(-10)" className={styles.paperShadow}><rect x="-89" y="-34" width="178" height="68" rx="34" fill={forest} /><path d="m-65 0 8 8 15-18" fill="none" stroke={paper} strokeWidth="3" strokeLinecap="round" /><text x="13" y="6" textAnchor="middle" fill={paper} fontSize="13" fontWeight="600" letterSpacing="1">{text}</text></g>;
}
function Document({ review = false, proposal = false }: { review?: boolean; proposal?: boolean }) {
  return <g data-piece transform="translate(167 65) rotate(4 150 180)" className={styles.paperShadow}><path d="M0 0h230l56 56v304H0Z" fill={paper} stroke="#d1d8c0" strokeWidth="2" /><path d="M230 0v56h56" fill="#ebe9d4" stroke="#d1d8c0" strokeWidth="2" /><text x="29" y="58" fill={forest} fontSize="11" fontWeight="650" letterSpacing="1.6">{review ? "AFTER THE CELEBRATION" : proposal ? "THE PROPOSAL" : "YOUR NEXT BOOKING"}</text><text x="29" y="102" fill={forest} fontSize={review || proposal ? 31 : 24} fontWeight="500">{review ? "Thank you." : proposal ? "Here’s the plan." : "Let’s work together."}</text>
    {review ? <><text x="29" y="134" fill="#78886c" fontSize="13">A few words go a long way.</text>{[0,1,2,3,4].map(i=><path data-star key={i} transform={`translate(${45+i*45} 190)`} d="m0-17 5 10 12 2-9 8 2 12-10-6-10 6 2-12-9-8 12-2Z" fill="#d3a45e" stroke="#bd8e4d" />)}<path d="M29 245h211m-211 25h183m-183 25h201" stroke="#dfe4d2" strokeWidth="7" strokeLinecap="round" /></> : <>{["The details", "The people", "The next step"].map((t,i)=><g key={t} transform={`translate(29 ${139+i*48})`}><text fill="#708266" fontSize="12">{t}</text><path d="M0 18h180" stroke="#dfe4d2" strokeWidth="6" strokeLinecap="round" /><path data-bar d={`M0 18h${[141,110,160][i]}`} stroke={i===1 ? orange : "#94a985"} strokeWidth="6" strokeLinecap="round" /></g>)}<Check x={216} y={294} size={31} /></>}
  </g>;
}
function Website() {
  return <g data-piece transform="translate(182 49) rotate(-4 140 203)" className={styles.paperShadow}><rect x="-10" y="-10" width="290" height="422" rx="35" fill={forest} /><rect width="270" height="402" rx="25" fill={paper} /><path d="M105 9h60" stroke={forest} strokeWidth="6" strokeLinecap="round" /><path d="M42 187v-79q94-111 187 0v79" fill="#e8ddc0" stroke="none" /><Flower x={133} y={132} scale={.8} /><text x="135" y="226" textAnchor="middle" fill={forest} fontSize="11" letterSpacing="1.5">YOU’RE INVITED</text><text x="135" y="262" textAnchor="middle" fill={forest} fontSize="28">Let’s celebrate.</text><path d="M85 287h100" stroke="#bf9c63" strokeWidth="2" /><rect x="48" y="315" width="174" height="43" rx="22" fill={forest} /><text x="135" y="342" textAnchor="middle" fill={paper} fontSize="13" fontWeight="600">Count me in</text><Check x={222} y={360} size={41} /></g>;
}

function Scene({ kind }: { kind: StoryKind }) {
  switch (kind) {
    case "celebration": return <><path d="M40 87Q320 165 600 70" fill="none" stroke="#b4bb98" strokeWidth="2" />{[83,180,282,388,493,577].map((x,i)=><g data-light key={x}><path d={`M${x} ${[97,116,123,119,103,82][i]}v10`} stroke="#a9b28c" strokeWidth="2" /><circle cx={x} cy={[114,133,140,136,120,99][i]} r="7" fill="#e7b979" stroke="#c19a61" strokeWidth="1.5" /></g>)}<Notebook x={55} y={127} scale={.78} /><Envelope x={437} y={130} scale={.73} /><Table x={336} y={337} scale={1.02} /><Person x={206} y={459} fill={orange} /><Person x={264} y={468} fill="#9cab84" /><Person x={322} y={471} fill="#c68b70" /><Person x={380} y={463} fill={forest} /><Confetti /></>;
    case "planner": return <><path data-connector d="M130 367Q185 485 414 401T510 135" fill="none" stroke="#bbc8a6" strokeWidth="2" strokeDasharray="5 8" /><Notebook x={101} y={88} scale={1.1} /><Clock /><Table x={448} y={351} scale={.63} /><Person x={455} y={448} /><Person x={510} y={443} fill={forest} /><Confetti /></>;
    case "client": return <><MoodBoard /><Flower x={534} y={254} scale={1.2} /><Approval /><Confetti /></>;
    case "vendor": return <><Document /><g data-piece transform="translate(93 286) rotate(-9)"><path d="m-49 41 24 112H27L51 41Z" fill="#d5b383" stroke="#b49670" strokeWidth="2" /><Flower x={0} y={12} scale={1.1} /><Flower x={-29} y={35} scale={.7} /><Flower x={32} y={32} scale={.7} /></g><Approval text="LET’S TALK" /><Confetti /></>;
    case "guest": return <><path d="M80 130q34-61 105-40M494 385q54 7 65-44" stroke="#b6c6a0" strokeWidth="2" fill="none" strokeDasharray="5 8" /><Envelope x={175} y={99} scale={1.3} /><Person x={135} y={411} /><Person x={194} y={439} fill={forest} /><Person x={252} y={453} fill="#ab9874" /><Check x={458} y={152} size={54} /><Confetti /></>;
    case "budget": return <><Notebook x={141} y={80} scale={1.24} budget /><g data-piece transform="translate(427 360) rotate(5)">{[0,1,2,3].map(i=><g key={i} transform={`translate(${i*18} ${-i*23})`}><path d="M-30 0v15q30 18 60 0V0" fill="#c49b56" stroke="#a57d3c" strokeWidth="2" /><ellipse rx="30" ry="12" fill="#e5c488" stroke="#b18b4d" strokeWidth="2" /></g>)}</g><Check x={438} y={120} size={48} /><Confetti /></>;
    case "proposal": return <><Document proposal /><Approval text="AGREED" /><Confetti /></>;
    case "website": return <><Website /><Flower x={113} y={322} scale={1.1} /><Person x={508} y={148} /><Person x={541} y={210} fill={forest} /><Confetti /></>;
    case "day": return <><Clock x={320} y={150} /><g data-piece transform="translate(100 259)"><path d="M24 20h385" stroke="#c7d0b7" strokeWidth="4" />{["Guests arrive", "Doors open", "Let’s celebrate"].map((text,i)=><g key={text} transform={`translate(${i*165} 0)`}><circle cx="23" cy="20" r="12" fill={i===2 ? orange : forest} /><text x="23" y="65" fill={forest} textAnchor="middle" fontSize="13">{text}</text></g>)}</g><Person x={221} y={402} /><Person x={280} y={415} fill={forest} /><Person x={339} y={415} fill="#c3af7e" /><Person x={398} y={402} fill="#b6836c" /><Confetti /></>;
    case "review": return <><Document review /><Flower x={513} y={302} scale={1.05} /><Confetti /></>;
  }
}

export function EventStory({ kind, compact = false }: { kind: StoryKind; compact?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const replay = useRef<() => void>(() => {});
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const pieces = element.querySelectorAll("[data-piece]");
      gsap.from(pieces, { y: "+=15", opacity: .5, duration: .9, stagger: .1, ease: "power3.out", scrollTrigger: { trigger: element, start: "top 95%", once: true } });
      const timeline = gsap.timeline({ repeat: -1, repeatDelay: 2.4, scrollTrigger: { trigger: element, start: "top bottom", end: "bottom top", toggleActions: "play pause resume pause" } });
      const invite = element.querySelectorAll("[data-invite]");
      if (invite.length) timeline.to(invite, { y: -18, duration: 1.1, ease: "power2.inOut", yoyo: true, repeat: 1 }, 0);
      const checks = element.querySelectorAll<SVGPathElement>("[data-check]");
      if (checks.length) timeline.fromTo(checks, { strokeDasharray: 32, strokeDashoffset: 32 }, { strokeDashoffset: 0, stagger: .25, duration: .55, ease: "power2.out" }, .1);
      const bars = element.querySelectorAll("[data-bar]");
      if (bars.length) timeline.fromTo(bars, { scaleX: .15, transformOrigin: "left center" }, { scaleX: 1, duration: 1.4, stagger: .2, ease: "power2.inOut" }, .1);
      const stamp = element.querySelectorAll("[data-stamp]");
      if (stamp.length) timeline.fromTo(stamp, { scale: .84, opacity: .3, transformOrigin: "center" }, { scale: 1, opacity: 1, duration: .7, ease: "back.out(1.5)" }, 1.1);
      const stars = element.querySelectorAll("[data-star]");
      if (stars.length) timeline.fromTo(stars, { scale: .5, transformOrigin: "center", opacity: .3 }, { scale: 1, opacity: 1, stagger: .13, duration: .6, ease: "back.out(1.4)" }, .2);
      timeline.to(element.querySelectorAll("[data-confetti]"), { y: -9, rotation: 8, transformOrigin: "center", opacity: .5, duration: 1.5, stagger: .05, ease: "sine.inOut", yoyo: true, repeat: 1 }, .3);
      const lights = element.querySelectorAll("[data-light], [data-flame]");
      if (!compact && lights.length) gsap.to(lights, { opacity: .45, duration: 1.6, stagger: .12, ease: "sine.inOut", yoyo: true, repeat: -1, scrollTrigger: { trigger: element, start: "top bottom", end: "bottom top", toggleActions: "play pause resume pause" } });
      replay.current = () => timeline.restart();
      return () => { replay.current = () => {}; };
    }, element);
    return () => media.revert();
  }, [kind, compact]);
  return <div ref={root} className={`${styles.story} ${compact ? styles.compact : ""}`} data-story-scene={kind}><svg viewBox="0 0 640 520" role="img" aria-label={labels[kind]} fill="none" xmlns="http://www.w3.org/2000/svg"><ellipse cx="320" cy="463" rx="235" ry="20" fill="#dce3ce" opacity=".55" /><Scene kind={kind} /></svg>{!compact && <button type="button" className={styles.replay} aria-label="Replay illustration" onClick={() => replay.current()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8v5h5M5 12a7 7 0 1 1 2 6" /></svg></button>}</div>;
}
