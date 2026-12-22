"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { isHireMeOpen } from "@/lib/hireMe";

const SCROLL_KEYS = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);

/**
 * Eased mouse-wheel scrolling and gliding anchor links for the desktop page.
 * Its frame loop runs only while the page is moving; at rest it costs nothing.
 * Touch, keyboard and scrollbar scrolling stay native, and visitors who prefer
 * reduced motion get plain scrolling.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.11,
      anchors: { duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4) },
      // The open Hire Me panel holds the page still and scrolls by itself.
      virtualScroll: () => !isHireMeOpen(),
      // A text box with more text than fits keeps the wheel.
      prevent: (node) => node instanceof HTMLTextAreaElement && node.scrollHeight > node.clientHeight,
    });

    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      if (lenis.isScrolling) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
        lenis.time = 0; // or the next start would count the pause as elapsed time
      }
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(loop); };
    lenis.on("virtual-scroll", wake);
    window.addEventListener("click", wake); // anchor links

    // The keyboard and the scrollbar take over at once from a glide in progress.
    const yieldGlide = () => { if (raf) lenis.scrollTo(window.scrollY, { immediate: true, force: true }); };
    const onKey = (e: KeyboardEvent) => { if (SCROLL_KEYS.has(e.key)) yieldGlide(); };
    const onPointer = (e: PointerEvent) => { if (e.clientX >= document.documentElement.clientWidth) yieldGlide(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("click", wake);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
      lenis.destroy();
    };
  }, []);

  return null;
}
