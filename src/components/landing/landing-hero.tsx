"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./landing-hero.module.css";
import landing from "./landing.module.css";

const eventTypes = ["event", "wedding", "birthday", "owambe", "conference"];
const film = "/videos/yoruba-celebration-hero.mp4";

type NetworkConnection = { saveData?: boolean; effectiveType?: string };

export function LandingHero() {
  const video = useRef<HTMLVideoElement>(null);
  const [rotationStep, setRotationStep] = useState(0);
  const word = eventTypes[rotationStep % eventTypes.length];
  const [intent, setIntent] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const media = video.current;
    if (!media) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: NetworkConnection }).connection;
    const saveBandwidth = connection?.saveData || /2g/.test(connection?.effectiveType ?? "");
    let visible = false;
    let rotation: number | undefined;

    function syncPlayback() {
      if (!media) return;
      const enabled = intent ?? !preference.matches;
      const active = enabled && visible && !document.hidden;
      setPlaying(enabled);

      if (active && (intent === true || !saveBandwidth)) {
        if (!media.getAttribute("src")) media.src = film;
        void media.play().catch(() => {
          // The still frame remains visible when autoplay is blocked.
        });
      } else {
        media.pause();
      }

      if (active && rotation === undefined) {
        rotation = window.setInterval(() => {
          setRotationStep(previous => previous + 1);
        }, 3000);
      } else if (!active && rotation !== undefined) {
        window.clearInterval(rotation);
        rotation = undefined;
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .2;
      syncPlayback();
    }, { threshold: .2 });
    observer.observe(media);
    preference.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    syncPlayback();

    return () => {
      observer.disconnect();
      preference.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      window.clearInterval(rotation);
      media.pause();
    };
  }, [intent]);

  return <section id="celebration" className={styles.hero} aria-labelledby="hero-title">
    <div className={styles.media}>
      <video ref={video} className={styles.video} poster="/images/landing/yoruba-celebration-hero.webp" loop muted playsInline preload="none" aria-hidden="true" />
    </div>

    <div className={styles.inner}>
      <div className={styles.copy}>
        <h1 id="hero-title">
          <span className={landing.srOnly}>Run your next event.</span>
          <span aria-hidden="true" className={styles.headline}>Run your next
            <span className={styles.word} data-hero-word={word}>
              <span key={rotationStep} data-changed={rotationStep !== 0}>{word}.</span>
            </span>
          </span>
        </h1>
        <p>Manage budgets, vendor bookings and RSVPs in one place.</p>
        <div className={styles.actions}>
          <Link href="/signup" className={`${landing.button} ${styles.primary}`}>Start planning for free</Link>
          <a href="#event-journey" className={styles.secondary}>See how it works</a>
        </div>
      </div>
    </div>

    <button className={styles.motionControl} type="button" aria-label={playing ? "Pause hero animation" : "Play hero animation"} onClick={() => setIntent(!playing)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {playing ? <path d="M9 5v14m6-14v14" /> : <path d="m9 5 11 7-11 7Z" />}
      </svg>
    </button>
  </section>;
}
