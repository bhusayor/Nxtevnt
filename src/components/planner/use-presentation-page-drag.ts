"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";

type Gesture = {
  pageId: string;
  x: number;
  y: number;
  vertical: boolean;
  dragging: boolean;
  listeners: AbortController;
};

export function usePresentationPageDrag(onMove: (pageId: string, index: number) => void) {
  const list = useRef<HTMLOListElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const frame = useRef(0);
  const [drop, setDrop] = useState<{ pageId: string; index: number } | null>(null);

  useEffect(() => () => {
    gesture.current?.listeners.abort();
    cancelAnimationFrame(frame.current);
  }, []);

  function cancel() {
    const wasDragging = Boolean(gesture.current?.dragging);
    gesture.current?.listeners.abort();
    gesture.current = null;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    setDrop(null);
    return wasDragging;
  }

  function inspect(drag: Gesture, autoScroll = false) {
    const rail = list.current;
    if (!rail) return null;
    const bounds = rail.getBoundingClientRect();
    const left = Math.max(0, bounds.left), right = Math.min(window.innerWidth, bounds.right);
    const top = Math.max(0, bounds.top), bottom = Math.min(window.innerHeight, bounds.bottom);
    if (drag.x < left || drag.x > right || drag.y < top || drag.y > bottom) return null;

    const pointer = drag.vertical ? drag.y : drag.x;
    if (autoScroll) {
      const start = drag.vertical ? top : left, end = drag.vertical ? bottom : right;
      const edge = Math.min(36, (end - start) / 4);
      const speed = pointer < start + edge ? -12 : pointer > end - edge ? 12 : 0;
      if (speed) {
        if (drag.vertical) rail.scrollTop += speed;
        else rail.scrollLeft += speed;
      }
    }

    const cards = Array.from(rail.querySelectorAll("[data-reorder-page]"));
    const next = cards.findIndex(card => {
      const rect = card.getBoundingClientRect();
      return pointer < (drag.vertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2);
    });
    return next < 0 ? cards.length : next;
  }

  function track() {
    const drag = gesture.current;
    if (!drag?.dragging) return;
    if (!list.current) { cancel(); return; }
    const index = inspect(drag, true);
    setDrop(current => index === null ? null : current?.pageId === drag.pageId && current.index === index ? current : { pageId: drag.pageId, index });
    frame.current = requestAnimationFrame(track);
  }

  function handle(pageId: string, index: number) {
    return {
      onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
        if (!event.isPrimary || event.button !== 0 || gesture.current || !list.current) return;
        const { pointerId, clientX: x, clientY: y } = event;
        const listeners = new AbortController();
        const drag: Gesture = { pageId, x, y, vertical: getComputedStyle(list.current).flexDirection === "column", dragging: false, listeners };
        gesture.current = drag;
        const options = { capture: true, signal: listeners.signal };

        window.addEventListener("pointermove", move => {
          if (move.pointerId !== pointerId) return;
          drag.x = move.clientX;
          drag.y = move.clientY;
          if (!drag.dragging && Math.hypot(drag.x - x, drag.y - y) >= 6) {
            drag.dragging = true;
            track();
          }
        }, options);
        window.addEventListener("pointerup", release => {
          if (release.pointerId !== pointerId) return;
          drag.x = release.clientX;
          drag.y = release.clientY;
          const target = drag.dragging ? inspect(drag) : null;
          cancel();
          if (target !== null) onMove(pageId, target > index ? target - 1 : target);
        }, options);
        window.addEventListener("pointercancel", interruption => {
          if (interruption.pointerId === pointerId) cancel();
        }, options);
        window.addEventListener("blur", cancel, { signal: listeners.signal });
      },
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
        if (!event.altKey) return;
        if (event.key === "ArrowUp") { event.preventDefault(); onMove(pageId, index - 1); }
        if (event.key === "ArrowDown") { event.preventDefault(); onMove(pageId, index + 1); }
      },
    };
  }

  return { list, drop, handle, cancel };
}
