"use client";
import { portfolioStats as STATS } from "@/lib/portfolio";

import React, { useEffect, useRef, useState } from "react";
import { onIntroPhase } from "@/lib/intro";



/** Counts every `data-count` number up from 0 in one frame loop, writing straight to the DOM. */
function countUp(root: HTMLElement) {
  const numbers = [...root.querySelectorAll<HTMLElement>("[data-count]")].flatMap((element) => {
    const match = /^(\d+(?:\.\d+)?)(.*)$/.exec(element.dataset.count ?? "");
    return match ? [{ element, target: parseFloat(match[1]), decimals: (match[1].split(".")[1] ?? "").length, suffix: match[2] }] : [];
  });
  const start = performance.now();
  let raf = requestAnimationFrame(function tick(now) {
    const p = Math.min(Math.max(0, now - start) / 1400, 1), eased = 1 - Math.pow(1 - p, 3);
    for (const n of numbers) n.element.textContent = (n.target * eased).toFixed(n.decimals) + n.suffix;
    if (p < 1) raf = requestAnimationFrame(tick);
  });
  return () => cancelAnimationFrame(raf);
}

export function StatsMarquee() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  // One observer, two jobs: kick off the count-up the first time the strip
  // appears, and pause the marquee animation whenever it's off screen.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let started = false;
    let stop = () => {};
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      if (entry.isIntersecting && !started) { started = true; stop = countUp(el); }
    });
    const cancel = onIntroPhase("revealing", () => observer.observe(el));
    return () => { cancel(); observer.disconnect(); stop(); };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative w-full py-2 sm:py-2.5 border-y border-white/10 bg-[#131c23] shadow-[0_8px_24px_rgba(0,0,0,0.22),0_-8px_24px_rgba(0,0,0,0.22)] overflow-hidden z-20"
    >
      <div className="relative z-0 flex overflow-hidden whitespace-nowrap group/marquee">
        <div
          className="flex flex-nowrap items-center gap-12 sm:gap-16 md:gap-24 w-max animate-marquee hover:[animation-play-state:paused] group-hover/marquee:[animation-play-state:paused]"
          style={{
            willChange: "transform",
            animationDuration: "60s",
            animationPlayState: inView ? undefined : "paused",
          }}
        >
          {[...Array(4)].map((_, i) => (
            <React.Fragment key={i}>
              {STATS.map((stat, j) => (
                <div key={`${i}-${j}`} className="flex items-center gap-12 sm:gap-16 md:gap-24 group">
                  {/* Stat Item */}
                  <div className="flex items-baseline gap-2 sm:gap-3 cursor-default transition-all duration-[600ms] ease-out hover:-translate-y-1">
                    <span className="font-display font-bold text-2xl sm:text-3xl text-[#f6f2ec] tracking-tight transition-colors duration-500 group-hover:text-gold">
                      {/* The final value holds the width, so counting never moves the strip. */}
                      <span className="inline-grid tabular-nums">
                        <span aria-hidden="true" className="invisible [grid-area:1/1]">{stat.value}</span>
                        <span data-count={stat.value} className="[grid-area:1/1]">{stat.value}</span>
                      </span>
                    </span>
                    <span
                      className="text-[10px] sm:text-xs font-semibold tracking-[0.25em] uppercase text-gold group-hover:text-gold transition-colors duration-500 font-researcher"
                      style={{ textShadow: "0 0 12px rgba(var(--gold-rgb),0.45)" }}
                    >
                      {stat.label}
                    </span>
                  </div>

                  {/* Static separator dot — no Framer Motion */}
                  <div className="h-1.5 w-1.5 rounded-full bg-gold/40 group-hover:bg-gold transition-colors duration-500 shadow-[0_0_8px_rgba(var(--gold-rgb),0.3)]" />
                </div>
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
