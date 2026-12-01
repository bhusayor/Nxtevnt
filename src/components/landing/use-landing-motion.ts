"use client";

import { useEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** Own only landing-page animations. Native scrolling and sticky layout stay intact. */
export function useLandingMotion(page: RefObject<HTMLDivElement | null>, paused: boolean) {
  useEffect(() => {
    const root = page.current;
    if (!root || paused) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    let disposed = false;
    const refresh = () => { if (!disposed) ScrollTrigger.refresh(); };
    const images = Array.from(root.querySelectorAll("img"));

    media.add({ desktop: "(min-width: 761px)", motion: "(prefers-reduced-motion: no-preference)" }, context => {
      if (!context.conditions?.motion) return;
      const desktop = context.conditions.desktop;
      root.setAttribute("data-motion-ready", "true");

      // Content is visible by default; only upcoming entrances are prepared.
      root.querySelectorAll<HTMLElement>("[data-reveal]").forEach(element => {
        if (element.dataset.seen === "true" || element.getBoundingClientRect().top < window.innerHeight * .94) {
          element.dataset.seen = "true";
          return;
        }
        gsap.fromTo(element, { autoAlpha: 0, y: desktop ? 36 : 20 }, {
          autoAlpha: 1, y: 0, duration: .85, ease: "power3.out",
          scrollTrigger: { trigger: element, start: "top 94%", once: true },
          onComplete: () => { element.dataset.seen = "true"; },
        });
      });

      root.querySelectorAll<HTMLElement>("[data-ambient]").forEach(section => {
        gsap.fromTo(section, { "--section-progress": 0 }, {
          "--section-progress": 1, ease: "none",
          scrollTrigger: {
            trigger: section, start: "top bottom", end: "bottom top", scrub: 1,
            onToggle: self => { section.dataset.inView = String(self.isActive); },
          },
        });
      });

      if (desktop) root.querySelectorAll<HTMLElement>("[data-event-photo]").forEach(photo => {
        gsap.fromTo(photo, { yPercent: -2, scale: 1.07 }, { yPercent: 2, scale: 1.07, ease: "none", scrollTrigger: { trigger: photo.parentElement, start: "top bottom", end: "bottom top", scrub: 1.2 } });
      });

      const scene = root.querySelector("[data-footer-scene]");
      if (scene) {
        gsap.fromTo(scene.querySelectorAll("[data-scene-layer]"), { y: desktop ? 24 : 12, opacity: .5 }, {
          y: 0, opacity: 1, duration: 1.2, stagger: .12, ease: "power2.out",
          scrollTrigger: { trigger: scene, start: "top 94%", once: true },
        });
        gsap.to(scene.querySelectorAll("[data-footer-frond]"), { rotation: 4, transformOrigin: "50% 85%", duration: 3.4, ease: "sine.inOut", repeat: -1, yoyo: true, stagger: .6,
          scrollTrigger: { trigger: scene, start: "top bottom", end: "bottom top", toggleActions: "play pause resume pause" } });
        gsap.to(scene.querySelector("[data-scene-people]"), { rotation: 2, x: 2, transformOrigin: "50% 100%", duration: 1.7, ease: "sine.inOut", repeat: -1, yoyo: true,
          scrollTrigger: { trigger: scene, start: "top bottom", end: "bottom top", toggleActions: "play pause resume pause" } });
        const bulbGlows = scene.querySelectorAll("[data-footer-glow]");
        gsap.to(bulbGlows, {
          opacity: .74, duration: 2.4, ease: "sine.inOut",
          stagger: { each: .08, from: "center", repeat: -1, yoyo: true },
          scrollTrigger: { trigger: scene, start: "top bottom", end: "bottom top", toggleActions: "play pause resume pause" },
        });
      }
      return () => {
        root.removeAttribute("data-motion-ready");
        root.querySelectorAll<HTMLElement>("[data-ambient]").forEach(section => { section.removeAttribute("data-in-view"); });
      };
    }, root);

    images.filter(image => !image.complete).forEach(image => image.addEventListener("load", refresh, { once: true }));
    void document.fonts.ready.then(refresh);
    return () => {
      disposed = true;
      images.forEach(image => image.removeEventListener("load", refresh));
      media.revert();
    };
  }, [page, paused]);
}
