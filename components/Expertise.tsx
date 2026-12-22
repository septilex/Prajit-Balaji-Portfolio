"use client";
import { EXPERTISE_DATA, type ExpertiseCategoryData } from "@/lib/portfolio";

import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useInView } from "framer-motion";
import { ScrollReveal } from "@/components/ScrollReveal";
import { useReveal } from "@/lib/useReveal";
import { AbstractTechIcon, getTechSubtitle } from "./artwork/EngineeringIllustration";

// The illustrations come alive under the pointer and rest otherwise. Two dozen of
// them moving at once repainted the whole section on every frame. The last one
// visited stays alive until another takes over, so none ever snaps to a stop in
// front of the visitor.
let aliveIcon = "";
const aliveListeners = new Set<() => void>();
const setAliveIcon = (id: string) => {
  aliveIcon = id;
  aliveListeners.forEach((listener) => listener());
};
const subscribeAlive = (listener: () => void) => {
  aliveListeners.add(listener);
  return () => { aliveListeners.delete(listener); };
};

function LiveTechIcon({ skill, isActive }: { skill: string; isActive: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { margin: "120px 0px" });
  const id = useId();
  const alive = useSyncExternalStore(subscribeAlive, () => aliveIcon === id, () => false);
  useEffect(() => {
    if (isActive) setAliveIcon(id);
  }, [isActive, id]);
  const live = near && (alive || isActive);
  return (
    <div ref={ref} data-live={live} className="tech-icon h-full w-full">
      <AbstractTechIcon skill={skill} isActive={isActive} animated={live} />
    </div>
  );
}

// ─── Creative Skill Cell ──────────────────────────────────────────────────────

// Hovering is all CSS: each changing surface is its own layer that fades or
// slides, so nothing is laid out or repainted while it moves.
const EASE = "ease-[cubic-bezier(0.16,1,0.3,1)]";

function CreativeSkillCell({ skill, index }: { skill: string; index: number }) {
  const [isActive, setActive] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div
      onMouseEnter={() => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setActive(true), 85); // ignore a pointer just passing over
      }}
      onMouseLeave={() => {
        clearTimeout(timer.current);
        setActive(false);
      }}
      className="group/ccell relative min-h-[220px] md:min-h-[260px]"
    >
      <div className={`relative flex h-full w-full flex-col justify-between overflow-hidden border border-ink-line/15 p-8 transition-transform duration-700 ${EASE} group-hover/ccell:-translate-y-1.5 md:p-10`}>
        {/* Polished surface and gold edge, faded in on hover */}
        <div aria-hidden className={`absolute inset-0 border border-gold/50 bg-[#fcfaf7] opacity-0 transition-opacity duration-500 ${EASE} group-hover/ccell:opacity-100`} />

        {/* Illustration over a soft gold glow */}
        <div className={`pointer-events-none absolute right-4 top-1/2 flex h-[85%] w-[40%] -translate-y-1/2 items-center justify-center transition-[scale] duration-700 ${EASE} group-hover/ccell:scale-[1.06] md:right-8`}>
          <div className="absolute h-48 w-48 shrink-0 rounded-full bg-[radial-gradient(circle,rgba(var(--gold-rgb),0.16)_0%,rgba(var(--gold-rgb),0.07)_42%,transparent_70%)]" />
          <div className="absolute h-24 w-24 rounded-full border border-dashed border-gold-lo/10" />
          <div className="relative z-10 h-full w-full">
            <LiveTechIcon skill={skill} isActive={isActive} />
          </div>
        </div>

        {/* Corner precision markers */}
        <div className="absolute right-0 top-0 m-4 h-3 w-3 border-r border-t border-ink-line/20" />
        <div className="absolute bottom-0 right-0 m-4 h-3 w-3 border-b border-r border-ink-line/20" />
        <div className="absolute left-0 top-0 m-4 h-3 w-3 border-l border-t border-ink-line/20" />
        <div className="absolute bottom-0 left-0 m-4 h-3 w-3 border-b border-l border-ink-line/20" />

        <div className="relative z-20 w-[55%]">
          <div className="mb-3 font-syne text-[18px] font-bold tracking-tight text-ink transition-colors duration-300 group-hover/ccell:text-gold-ink md:text-[22px]">
            {skill}
          </div>
          <div className="font-mono text-[9px] uppercase tracking-widest text-ink-soft/40 transition-colors duration-300 group-hover/ccell:text-ink-soft/70 md:text-[11px]">
            {getTechSubtitle(skill)}
          </div>
        </div>

        <div className="relative z-20 mt-20 flex w-[95%] items-center gap-4">
          <div className="font-mono text-[11px] font-bold text-gold-ink">{String(index + 1).padStart(2, "0")}</div>
          <div className="relative h-px flex-1 bg-ink-line/10">
            <div className={`absolute inset-0 origin-left scale-x-0 bg-gold/60 transition-[scale] duration-700 ${EASE} group-hover/ccell:scale-x-100`} />
            <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink-line/20 bg-marble" />
          </div>
          <div className={`font-mono text-[14px] text-ink-soft/30 transition-[translate,color] duration-500 ${EASE} group-hover/ccell:-translate-y-0.5 group-hover/ccell:translate-x-0.5 group-hover/ccell:text-gold-ink`}>
            &#8599;
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Expertise Row ────────────────────────────────────────────────────────────

function ExpertiseRow({ category, index }: { category: ExpertiseCategoryData; index: number }) {
  const gridRef = useReveal<HTMLDivElement>();
  return (
    <div className="relative flex flex-col border-t border-ink-line/15 py-16 md:py-24">
      {/* Top Header Row */}
      <ScrollReveal className="mb-16 flex w-full flex-col md:mb-24 md:flex-row">
        <div className="relative z-10 mb-8 flex w-full flex-col justify-start md:mb-0 md:w-[30%] md:pr-12">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[13px] font-bold text-gold-ink">{String(index + 1).padStart(2, "0")}</span>
            <span className="font-mono text-[12px] font-bold uppercase tracking-[0.2em] text-ink-line">/ {category.title}</span>
            {/* Tiny circle indicator from reference */}
            <div className="ml-2 flex h-6 w-6 items-center justify-center rounded-full border border-gold-lo/30">
              <div className="h-1.5 w-1.5 rounded-full bg-gold" />
            </div>
          </div>
        </div>

        <div className="relative z-10 flex w-full flex-col justify-center border-ink-line/15 md:w-[70%] md:border-l md:pl-12">
          <h3 className="mb-4 font-syne text-3xl font-bold tracking-tight text-ink md:text-5xl">{category.title}</h3>
          <p className="max-w-3xl font-sans text-base leading-relaxed text-ink-line/70 md:text-lg">{category.description}</p>
        </div>
      </ScrollReveal>

      {/* Full-width grid; its cells arrive one after another */}
      <div ref={gridRef} className="reveal-group z-10 grid w-full grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3 lg:gap-12">
        {category.skills.map((skill, i) => <CreativeSkillCell key={skill} index={i} skill={skill} />)}
      </div>
    </div>
  );
}

// ─── Main Export ─────────────────────────────────────────────────────────────

const expertiseStyles = `
  @keyframes spin-slow { to { transform: rotate(360deg); } }
  @keyframes spin-slow-reverse { to { transform: rotate(-360deg); } }
  @keyframes float-y-3 {
    0%, 100% { transform: translateY(-3px); }
    50% { transform: translateY(3px); }
  }
  @keyframes float-y-2 {
    0%, 100% { transform: translateY(-2px); }
    50% { transform: translateY(2px); }
  }
  @keyframes float-y-1.5 {
    0%, 100% { transform: translateY(-1.5px); }
    50% { transform: translateY(1.5px); }
  }
  @keyframes float-y-1 {
    0%, 100% { transform: translateY(-1px); }
    50% { transform: translateY(1px); }
  }
  @keyframes float-x-1 {
    0%, 100% { transform: translateX(-1px); }
    50% { transform: translateX(1px); }
  }
  @keyframes pulse-opacity-fast {
    0%, 100% { opacity: 0.2; }
    50% { opacity: 1; }
  }
  .anim-pulse-op-fast { animation: pulse-opacity-fast 3s ease-in-out infinite; }

  /* Illustrations rest until they are pointed at */
  .tech-icon:not([data-live="true"]) * { animation-play-state: paused !important; }
  @media (prefers-reduced-motion: reduce) {
    .tech-icon * { animation: none !important; }
  }
`;

export function Expertise() {
  return (
    <section id="stack" className="relative w-full px-6 md:px-12 py-24 md:py-32 overflow-hidden selection:bg-gold/30">
      <style>{expertiseStyles}</style>
      <div className="max-w-7xl mx-auto w-full">
        
        {/* Title */}
        <ScrollReveal className="flex items-center gap-4 mb-12">
           <span className="font-researcher text-gold-ink text-lg font-bold tracking-[0.2em]">04</span>
           <h2 className="font-syne font-black text-3xl md:text-5xl text-ink uppercase tracking-tighter">
             <span className="text-[0.7em]"><span className="text-[1.25em]">M</span>Y</span> <span className="gold-text"><span className="text-[1.25em]">E</span>XPERTISE</span>
           </h2>
        </ScrollReveal>

        {/* Spec-sheet Header Strip */}
        <ScrollReveal
          delay={150}
          className="flex flex-col md:flex-row justify-between items-start md:items-center border-t border-b border-ink-line/20 py-4 mb-12 text-[10px] md:text-[11px] font-mono uppercase tracking-[0.25em] text-ink-line/60"
        >
          <div className="mb-2 md:mb-0">[ SPEC SHEET // 2026 ]</div>
          <div className="hidden md:block text-center flex-1">Applied Expertise & Production Stack</div>
          <div className="flex items-center gap-3">
            <div className="h-1.5 w-1.5 animate-pulse bg-gold" />
            <span className="text-ink font-bold">VERIFIED STACK</span>
          </div>
        </ScrollReveal>

        {/* Stacked Rows */}
        <div className="flex flex-col">
          {EXPERTISE_DATA.map((cat, i) => (
            <ExpertiseRow key={cat.title} category={cat} index={i} />
          ))}
          {/* Final closing border */}
          <div className="border-t border-ink-line/15 w-full" />
        </div>

      </div>
    </section>
  );
}
