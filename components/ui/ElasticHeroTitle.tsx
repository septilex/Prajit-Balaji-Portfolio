"use client";

import React, { useEffect, useRef, useCallback } from "react";
import { observeAnimationActivity } from "@/lib/animationActivity";

// ─── ElasticHeroTitle ─────────────────────────────────────────────────────────
// Renders "PRAJIT BALAJI" with each letter in its own clipped slot.
//
// A completely cursor-independent loop randomly picks letters and performs
// a DIRECTIONAL EXIT + OPPOSITE-SIDE RE-ENTRY animation:
//
//   UP:    letter exits top     → clone enters from bottom
//   DOWN:  letter exits bottom  → clone enters from top
//   LEFT:  letter exits left    → clone enters from right
//   RIGHT: letter exits right   → clone enters from left
//
// Each letter slot has overflow:hidden so exit/entry are visually clipped.
// The magnetic cursor effect is handled by the <Magnetic> wrapper in the
// parent — this component has zero cursor awareness.

interface ElasticHeroTitleProps {
  className?: string;
  style?: React.CSSProperties;
}

const TITLE_CHARS = "PRAJIT BALAJI".split("");
const SURNAME_START = TITLE_CHARS.indexOf(" ") + 1;

type Direction = "up" | "down" | "left" | "right";
const DIRECTIONS: Direction[] = ["up", "down", "left", "right"];
const isCompactViewport = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;

export function ElasticHeroTitle({ className, style }: ElasticHeroTitleProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const activeRef = useRef(false);
  const mainRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const animatingRef = useRef<Set<number>>(new Set());
  const activeDirsRef = useRef<Set<Direction>>(new Set());
  const loopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleNextRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(true);
  const usageRef = useRef({ word1: 0, word2: 0 });
  const recentLettersRef = useRef<number[]>([]);

  // Indices of actual letters (not spaces)
  const letterIndices = TITLE_CHARS
    .map((ch, i) => (ch !== " " ? i : -1))
    .filter((i) => i !== -1);

  // ── Animate a single letter with exit + re-entry ──────────────────────────
  const animateLetter = useCallback((idx: number, dir: Direction) => {
    if (!mountedRef.current || !activeRef.current) return;
    if (animatingRef.current.has(idx)) return; // already in-flight

    const mainEl = mainRefs.current[idx];
    const container = mainEl?.parentElement;
    if (!mainEl || !container) return;

    animatingRef.current.add(idx);
    activeDirsRef.current.add(dir);

    // Travel distance — enough to fully leave the clipped slot
    const vDist = container.offsetHeight + 6;
    const hDist = container.offsetWidth + 6;

    let exitX = 0,
      exitY = 0,
      entryFromX = 0,
      entryFromY = 0;

    switch (dir) {
      case "up":
        exitY = -vDist;
        entryFromY = vDist;
        break;
      case "down":
        exitY = vDist;
        entryFromY = -vDist;
        break;
      case "left":
        exitX = -hDist;
        entryFromX = hDist;
        break;
      case "right":
        exitX = hDist;
        entryFromX = -hDist;
        break;
    }

    // Slower, elegant pacing (decreasing speed more)
    const exitDur = 1.2 + Math.random() * 0.6; // 1.2s - 1.8s
    const gapDur = 0.1 + Math.random() * 0.1; // 100-200ms empty slot
    const entryDur = 1.2 + Math.random() * 0.6; // 1.2s - 1.8s

    const total = exitDur + gapDur + entryDur;
    const at = (x: number, y: number) => `translate3d(${x}px, ${y}px, 0)`;

    // One native animation: slow start out, a brief empty slot, then a fast start
    // easing to an exact stop. The browser plays it off the main thread, so the
    // letters keep gliding even while the page is busy.
    const animation = mainEl.animate(
      [
        { transform: at(0, 0), easing: "cubic-bezier(0.55, 0.085, 0.68, 0.53)" },
        { transform: at(exitX, exitY), offset: exitDur / total, easing: "step-end" },
        { transform: at(entryFromX, entryFromY), offset: (exitDur + gapDur) / total, easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)" },
        { transform: at(0, 0) },
      ],
      { duration: total * 1000 }
    );
    animation.onfinish = () => {
      animatingRef.current.delete(idx);
      activeDirsRef.current.delete(dir);
      // Immediately replenish if we dropped below minimum (desktop only;
      // phones run on their own slower timer — see scheduleNext)
      if (scheduleNextRef.current && !isCompactViewport()) scheduleNextRef.current();
    };
  }, []);

  // ── Scheduling loop ───────────────────────────────────────────────────────
  const scheduleNext = useCallback(() => {
    if (!mountedRef.current || !activeRef.current) return;

    // Phones: the name is set on two lines at poster scale, so 2–4 letters in
    // flight at once left it unreadable. Move one letter at a time, with a
    // pause between moves.
    if (isCompactViewport()) {
      if (animatingRef.current.size === 0) {
        const letters = TITLE_CHARS.map((ch, i) => (ch !== " " ? i : -1)).filter(
          (i) => i !== -1 && !recentLettersRef.current.includes(i)
        );
        const idx = letters[Math.floor(Math.random() * letters.length)];
        recentLettersRef.current = [...recentLettersRef.current, idx].slice(-6);
        animateLetter(idx, DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)]);
      }
      if (loopRef.current) clearTimeout(loopRef.current);
      loopRef.current = setTimeout(() => {
        if (mountedRef.current) scheduleNext();
      }, 1800 + Math.random() * 1400);
      return;
    }

    const activeCount = animatingRef.current.size;
    const numAvailableDirs = 4 - activeCount;

    // Enforce 2 to 4 active letters per cycle. Wait if < 2 available.
    if (numAvailableDirs < 2) {
      if (loopRef.current) clearTimeout(loopRef.current);
      loopRef.current = setTimeout(() => {
        if (mountedRef.current) scheduleNext();
      }, 200 + Math.random() * 200);
      return;
    }

    const availableDirs = DIRECTIONS.filter((d) => !activeDirsRef.current.has(d));
    const numToAnimate = Math.floor(Math.random() * (numAvailableDirs - 2 + 1)) + 2;

    const word1 = [0, 1, 2, 3, 4, 5]; // PRAJIT
    const word2 = [7, 8, 9, 10, 11, 12]; // BALAJI

    let pickW1 = 0;
    let pickW2 = 0;

    if (numToAnimate === 2) {
      pickW1 = 1; pickW2 = 1;
    } else if (numToAnimate === 4) {
      pickW1 = 2; pickW2 = 2;
    } else if (numToAnimate === 3) {
      if (usageRef.current.word1 <= usageRef.current.word2) {
        pickW1 = 2; pickW2 = 1;
      } else {
        pickW1 = 1; pickW2 = 2;
      }
    }

    usageRef.current.word1 += pickW1;
    usageRef.current.word2 += pickW2;

    const availableWord1 = word1.filter((i) => !animatingRef.current.has(i));
    const availableWord2 = word2.filter((i) => !animatingRef.current.has(i));

    let w1Candidates = availableWord1.filter((i) => !recentLettersRef.current.includes(i));
    if (w1Candidates.length < pickW1) w1Candidates = availableWord1;

    let w2Candidates = availableWord2.filter((i) => !recentLettersRef.current.includes(i));
    if (w2Candidates.length < pickW2) w2Candidates = availableWord2;

    const selectedW1 = [...w1Candidates].sort(() => Math.random() - 0.5).slice(0, pickW1);
    const selectedW2 = [...w2Candidates].sort(() => Math.random() - 0.5).slice(0, pickW2);
    
    const selectedIndices = [...selectedW1, ...selectedW2].sort(() => Math.random() - 0.5);
    const shuffledDirs = [...availableDirs].sort(() => Math.random() - 0.5);

    recentLettersRef.current = [...recentLettersRef.current, ...selectedIndices].slice(-6);

    selectedIndices.forEach((idx, i) => {
      const dir = shuffledDirs[i];
      activeDirsRef.current.add(dir);
      animatingRef.current.add(idx);

      const delay = Math.random() * 150; 
      setTimeout(() => {
        if (mountedRef.current) {
          animatingRef.current.delete(idx);
          activeDirsRef.current.delete(dir);
          animateLetter(idx, dir);
        } else {
          animatingRef.current.delete(idx);
          activeDirsRef.current.delete(dir);
        }
      }, delay);
    });

    if (loopRef.current) clearTimeout(loopRef.current);
    const nextDelay = 300 + Math.random() * 900;
    loopRef.current = setTimeout(() => {
      if (mountedRef.current) scheduleNext();
    }, nextDelay);
  }, [animateLetter]);

  useEffect(() => {
    scheduleNextRef.current = scheduleNext;
  }, [scheduleNext]);

  // ── Mount / unmount ───────────────────────────────────────────────────────
  useEffect(() => {
    mountedRef.current = true;

    // Start the letter loop only once the intro curtain is fully gone, so the
    // letters never compete with the preloader / curtain-lift animation.
    const heading = headingRef.current;
    if (!heading) return;
    const cancelIntro = observeAnimationActivity(heading, (active) => {
      activeRef.current = active;
      if (loopRef.current) clearTimeout(loopRef.current);
      if (!active) return;
      const initialDelay = 300 + Math.random() * 400;
      loopRef.current = setTimeout(() => {
        if (mountedRef.current) scheduleNext();
      }, initialDelay);
    });

    return () => {
      cancelIntro();
      mountedRef.current = false;
      if (loopRef.current) clearTimeout(loopRef.current);
      mainRefs.current.forEach((el) => el?.getAnimations().forEach((animation) => animation.cancel()));
    };
  }, [scheduleNext]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <h1 ref={headingRef} className={className} style={style}>
      {TITLE_CHARS.map((ch, i) => {
        if (ch === " ") {
          // Phones: break the name onto two lines (PRAJIT / BALAJI).
          // md+: the original single line with a 0.3em gap.
          return (
            <React.Fragment key={`space-${i}`}>
              <br className="md:hidden" />
              <span className="hidden md:inline-block" style={{ width: "0.3em" }}>
                &nbsp;
              </span>
            </React.Fragment>
          );
        }
        return (
          <span
            key={`slot-${i}`}
            style={{
              display: "inline-block",
              overflow: "hidden",
              position: "relative",
              verticalAlign: "top",
              // Breathing room on every side so the heavy, tightly tracked
              // glyphs are never clipped at rest (the black weight overhangs
              // its advance width). Negative margins cancel it, so the
              // letter spacing stays identical to plain text.
              padding: "0.2em 0.12em",
              margin: "-0.2em -0.12em",
            }}
          >
            {/* Main letter */}
            <span
              ref={(el) => {
                mainRefs.current[i] = el;
              }}
              // The surname is lettered in brushed gold. The padding widens the
              // painted area, so the metal covers each glyph's overhang.
              className={i >= SURNAME_START ? "gold-text" : undefined}
              style={{
                display: "inline-block",
                willChange: "transform",
                padding: "0.2em 0.12em",
                margin: "-0.2em -0.12em",
              }}
            >
              {ch}
            </span>
          </span>
        );
      })}
    </h1>
  );
}
