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

      const heading = root.querySelector("[data-hero-copy]");
      if (heading && heading.getBoundingClientRect().top >= 0) gsap.fromTo(heading.children, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .12, duration: 1, ease: "power3.out" });

      const hero = root.querySelector<HTMLElement>("[data-hero-stage]");
      const positions = root.querySelectorAll<HTMLElement>("[data-orbit-position]");
      if (hero) {
        // Idle drift lives on the image; scroll and pointer depth have their own layers.
        positions.forEach((position, index) => {
          const photo = position.querySelector("[data-orbit-photo]");
          gsap.to(photo, { y: index % 2 ? 9 : -10, rotation: `+=${index % 2 ? 3 : -3}`, duration: 3.8 + index * .24, ease: "sine.inOut", repeat: -1, yoyo: true,
            scrollTrigger: { trigger: hero, start: "top bottom", end: "bottom top", toggleActions: "play pause resume pause" } });
          gsap.to(position, { y: -70 - index * 9, x: index % 2 ? 35 : -35, autoAlpha: .12, ease: "none",
            scrollTrigger: { trigger: hero, start: "top top", end: "bottom 15%", scrub: 1.1 } });
        });
        if (desktop && window.matchMedia("(pointer: fine)").matches) {
          const layers = Array.from(root.querySelectorAll<HTMLElement>("[data-orbit-depth]"));
          const setters = layers.map((layer, index) => ({ x: gsap.quickTo(layer, "x", { duration: 1.1, ease: "power2.out" }), y: gsap.quickTo(layer, "y", { duration: 1.1, ease: "power2.out" }), depth: 8 + index % 4 * 4 }));
          const move = (event: PointerEvent) => {
            const bounds = hero.getBoundingClientRect();
            setters.forEach(({x,y,depth}) => { x((event.clientX / bounds.width - .5) * depth); y(((event.clientY - bounds.top) / bounds.height - .5) * depth); });
          };
          const reset = () => setters.forEach(({x,y}) => { x(0); y(0); });
          hero.addEventListener("pointermove", move);
          hero.addEventListener("pointerleave", reset);
          context.add(() => () => { hero.removeEventListener("pointermove", move); hero.removeEventListener("pointerleave", reset); });
        }
      }
      const film = root.querySelector("[data-film-expand]");
      if (film) gsap.fromTo(film, { scale: desktop ? .76 : .9, y: desktop ? 45 : 24, borderRadius: 32 }, { scale: 1, y: 0, borderRadius: desktop ? 20 : 15, ease: "none",
        scrollTrigger: { trigger: film.parentElement, start: "top bottom", end: "top 18%", scrub: .8 } });

      if (desktop) root.querySelectorAll<HTMLElement>("[data-event-photo]").forEach(photo => {
        gsap.fromTo(photo, { yPercent: -2, scale: 1.07 }, { yPercent: 2, scale: 1.07, ease: "none", scrollTrigger: { trigger: photo.parentElement, start: "top bottom", end: "bottom top", scrub: 1.2 } });
      });

      if (desktop) {
        const photo = root.querySelector("[data-cta-photo]");
        if (photo) gsap.fromTo(photo, { scale: 1.12, yPercent: -4 }, { scale: 1.04, yPercent: 3, ease: "none", scrollTrigger: { trigger: photo.parentElement, start: "top bottom", end: "bottom top", scrub: 1.3 } });
      }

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
