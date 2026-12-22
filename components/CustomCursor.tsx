"use client";

import React, { useEffect, useRef } from "react";

// ─── CustomCursor ─────────────────────────────────────────────────────────────
// Dot + trailing ring. The dot tracks the pointer 1:1 (no lag), the ring glides
// after it. Interactive elements grow the ring; mousedown contracts it. The frame
// loop runs only while the ring is catching up, and writes nothing but transforms.

/** How quickly the ring closes in on the pointer, per second. */
const RING_SPEED = 20;

export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Touch devices keep their native behavior
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    // Hides the native cursor via CSS (scoped to this class)
    document.documentElement.classList.add("has-custom-cursor");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let mx = 0, my = 0, rx = 0, ry = 0;
    let visible = false;
    let raf = 0, last = 0;
    let under: EventTarget | null = null;

    const frame = (now: number) => {
      const dt = last ? Math.min(now - last, 50) / 1000 : 1 / 60;
      last = now;
      const k = still ? 1 : 1 - Math.exp(-RING_SPEED * dt);
      rx += (mx - rx) * k;
      ry += (my - ry) * k;
      const settled = Math.abs(mx - rx) + Math.abs(my - ry) < 0.1;
      if (settled) { rx = mx; ry = my; }
      dot.style.translate = `${mx}px ${my}px`;
      ring.style.translate = `${rx}px ${ry}px`;
      raf = settled ? 0 : requestAnimationFrame(frame);
      if (settled) last = 0;
    };

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (!visible) {
        visible = true;
        rx = mx;
        ry = my;
        dot.style.opacity = "1";
        ring.style.opacity = "1";
      }
      if (e.target !== under && e.target instanceof Element) {
        under = e.target;
        const away = !!e.target.closest(".native-cursor");
        ring.classList.toggle("cursor-away", away);
        dot.classList.toggle("cursor-away", away);
        const interactive = !!e.target.closest("a, button, [role='button'], input, textarea, select, label");
        const green = !!e.target.closest("[data-cursor='github-graph']");
        ring.classList.toggle("cursor-ring--active", interactive);
        dot.classList.toggle("cursor-dot--active", interactive);
        ring.classList.toggle("cursor-ring--green", green);
        dot.classList.toggle("cursor-dot--green", green);
      }
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const onLeave = () => {
      visible = false;
      dot.style.opacity = "0";
      ring.style.opacity = "0";
    };

    const onDown = () => ring.classList.add("cursor-ring--down");
    const onUp = () => ring.classList.remove("cursor-ring--down");

    window.addEventListener("mousemove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.documentElement.classList.remove("has-custom-cursor");
    };
  }, []);

  return (
    <>
      <div ref={dotRef} aria-hidden="true" className="cursor-dot" />
      <div ref={ringRef} aria-hidden="true" className="cursor-ring" />
    </>
  );
}
