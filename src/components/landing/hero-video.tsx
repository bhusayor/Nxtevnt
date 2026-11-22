"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./landing.module.css";

type Connection = { saveData?: boolean; effectiveType?: string };

export function HeroVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const [intent, setIntent] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const media = video.current;
    if (!media) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: Connection }).connection;
    let visible = media.getBoundingClientRect().top < window.innerHeight;
    let ready = false;
    const update = () => {
      const automatic = !preference.matches && !connection?.saveData && !/2g/.test(connection?.effectiveType || "");
      if (!ready || intent === false || document.hidden || !visible || (intent !== true && !automatic)) { media.pause(); return; }
      // Assign only after eligibility is known, so reduced-motion/data-saver visits do not fetch the film.
      const source = "/videos/celebration-film.mp4";
      if (media.getAttribute("src") !== source) media.src = source;
      media.muted = true;
      media.defaultMuted = true;
      void media.play().catch(() => {});
    };
    const start = () => { ready = true; update(); };
    const timer = window.setTimeout(start, intent === true ? 0 : 450);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    media.addEventListener("play", onPlay);
    media.addEventListener("pause", onPause);
    const observer = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? false; update(); });
    observer.observe(media);
    preference.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      media.removeEventListener("play", onPlay);
      media.removeEventListener("pause", onPause);
      media.pause();
      observer.disconnect();
      preference.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [intent]);

  return <><div className={styles.heroMedia} data-hero-visual><video ref={video} className={styles.heroVideo} muted loop playsInline preload="none" poster="/images/landing/celebration-film-poster.webp" aria-hidden="true" /></div><button type="button" className={styles.videoControl} aria-label={playing ? "Pause celebration video" : "Play celebration video"} onClick={() => setIntent(!playing)}>{playing ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7Z" /></svg>}</button></>;
}
