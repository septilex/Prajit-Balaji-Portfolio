"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  MotionValue,
} from "framer-motion";

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";

// ─── MagneticNavItem ──────────────────────────────────────────────────────────
// Adapts the dock's distance-based MotionValue into a nav pill hover system.
// mouseX is the shared pageX value passed from the parent nav group.

interface MagneticNavItemProps {
  href: string;
  label: string;
  isActive: boolean;
  mouseX: MotionValue<number>;
}

export function MagneticNavItem({ href, label, isActive, mouseX }: MagneticNavItemProps) {
  const ref = useRef<HTMLAnchorElement>(null);

  // Letter-scramble "decode" on hover (case-preserving to avoid width jumps)
  const [display, setDisplay] = useState(label);
  const scrambleTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const startScramble = () => {
    let iteration = 0;
    if (scrambleTimer.current) clearInterval(scrambleTimer.current);

    scrambleTimer.current = setInterval(() => {
      setDisplay(
        label
          .split("")
          .map((ch, i) => {
            if (ch === " ") return " ";
            if (i < iteration) return label[i];
            const pool = ch === ch.toUpperCase() ? UPPER : LOWER;
            return pool[Math.floor(Math.random() * pool.length)];
          })
          .join("")
      );

      if (iteration >= label.length && scrambleTimer.current) {
        clearInterval(scrambleTimer.current);
      }
      iteration += 1 / 2;
    }, 28);
  };

  const stopScramble = () => {
    if (scrambleTimer.current) clearInterval(scrambleTimer.current);
    setDisplay(label);
  };

  useEffect(() => {
    return () => {
      if (scrambleTimer.current) clearInterval(scrambleTimer.current);
    };
  }, []);

  // Distance from cursor center to this element's center (in px). The centre is
  // measured once per visit: reading it on every mouse move forced a re-layout.
  const centerRef = useRef<number | null>(null);
  useEffect(() => mouseX.on("change", (x) => { if (x === Infinity) centerRef.current = null; }), [mouseX]);
  const distance = useTransform(mouseX, (val) => {
    if (val === Infinity) return Infinity; // pointer away: nothing to measure
    if (centerRef.current === null) {
      const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
      centerRef.current = bounds.x + bounds.width / 2;
    }
    return val - centerRef.current;
  });

  // Scale: hover center → 1.14, neighbors fall off naturally
  const scaleSync = useTransform(distance, [-120, 0, 120], [1, 1.12, 1]);
  const scale = useSpring(scaleSync, { mass: 0.08, stiffness: 280, damping: 18 });

  // Slight upward lift toward the cursor
  const ySync = useTransform(distance, [-100, 0, 100], [0, -3, 0]);
  const y = useSpring(ySync, { mass: 0.08, stiffness: 260, damping: 18 });

  // Gold bloom on proximity
  const bgOpacitySync = useTransform(distance, [-80, 0, 80], [0, 1, 0]);
  const bgOpacity = useSpring(bgOpacitySync, { mass: 0.08, stiffness: 260, damping: 22 });

  return (
    <motion.a
      ref={ref}
      href={href}
      onMouseEnter={startScramble}
      onMouseLeave={stopScramble}
      style={{ scale, y }}
      className={`font-syne relative inline-block rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors duration-150 select-none ${
        isActive
          ? "text-ink"
          : "text-ink-soft/85 hover:text-ink"
      }`}
    >
      {/* Gold liquid glass: translucent tint, light top rim, soft drop shadow.
          The active section is solid brushed gold. */}
      <span
        aria-hidden
        className={`absolute inset-0 rounded-full border border-white/55 shadow-[0_6px_16px_-4px_rgba(var(--gold-rgb),0.35),inset_0_1px_0_rgba(255,255,255,0.65),inset_0_-2px_6px_rgba(var(--gold-rgb),0.16)] ${
          isActive
            ? "gold-metal"
            : "bg-gradient-to-b from-gold-hi/45 to-gold/60"
        }`}
      />
      {/* Brighter tint and glow — fades in on proximity */}
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-full bg-gold/35 shadow-[0_10px_24px_-4px_rgba(var(--gold-rgb),0.5)]"
        style={{ opacity: bgOpacity }}
      />
      {/* The real label holds the width; while the letters scramble they are drawn
          over it, so the other nav items never shift. */}
      <span className="relative z-10 block">
        <span className={display === label ? "" : "invisible"}>{label}</span>
        {display !== label && <span aria-hidden className="absolute inset-0 text-center whitespace-nowrap">{display}</span>}
      </span>
    </motion.a>
  );
}

// ─── MagneticNavGroup ─────────────────────────────────────────────────────────
// Wraps nav items and provides the shared mouseX MotionValue.

interface NavItem {
  id: string;
  label: string;
}

interface MagneticNavGroupProps {
  items: NavItem[];
  activeSection: string;
}

export function MagneticNavGroup({ items, activeSection }: MagneticNavGroupProps) {
  const mouseX = useMotionValue(Infinity);

  return (
    <div
      className="hidden lg:flex items-center gap-0.5"
      onMouseMove={(e) => mouseX.set(e.pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
    >
      {items.map((item) => (
        <MagneticNavItem
          key={item.id}
          href={`#${item.id}`}
          label={item.label}
          isActive={activeSection === item.id}
          mouseX={mouseX}
        />
      ))}
    </div>
  );
}
