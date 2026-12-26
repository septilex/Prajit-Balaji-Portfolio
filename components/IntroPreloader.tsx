"use client";

import { useEffect, useRef, useState } from "react";
import { onPortfolioReady, setIntroPhase } from "@/lib/intro";
import s from "./intro.module.css";

const WORDS = ["Innovating,", "Empowering,", "Delivering."];
const PERCENT = Array.from({ length: 11 }, (_, i) => `${i * 10}%`);

// Long enough for the words to land and the gold to reach 90%.
const MIN_TIME = 1900;
// Never hold a visitor on a slow connection longer than this.
const MAX_TIME = 7000;

function Words({ gold = false }: { gold?: boolean }) {
  return (
    <div className={`${s.row} ${gold ? s.gold : ""}`}>
      {WORDS.map((word, i) => (
        <span key={word} className={s.slot}>
          <span className={`${s.word} ${gold ? "gold-text" : ""}`} style={{ "--i": i } as React.CSSProperties}>{word}</span>
        </span>
      ))}
    </div>
  );
}

/**
 * Desktop intro. It is part of the server HTML and moves only with CSS transform
 * and opacity animations, which the browser runs off the main thread. That is
 * what keeps it smooth: the whole portfolio mounts underneath while it plays.
 *
 * The curtain lifts when the page behind it is ready, not on a blind timer.
 */
export function IntroPreloader() {
  const [stage, setStage] = useState<"playing" | "leaving" | "gone">("playing");
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    // Phones, tablets and reduced motion: CSS already hides the overlay.
    if (getComputedStyle(root).display === "none") {
      const skip = setTimeout(() => {
        setStage("gone");
        setIntroPhase("done");
      }, 0);
      return () => clearTimeout(skip);
    }

    document.body.style.overflow = "hidden";
    let minTimer: ReturnType<typeof setTimeout> | undefined;
    // Only once: a late timer must not bring the curtain back.
    const leave = () => setStage((now) => (now === "playing" ? "leaving" : now));
    const cancelReady = onPortfolioReady(() => {
      // The CSS animations began at first paint, before React started.
      const started = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
      minTimer = setTimeout(leave, Math.max(0, MIN_TIME - (performance.now() - started)));
    });
    const maxTimer = setTimeout(leave, MAX_TIME);
    return () => {
      cancelReady();
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (stage !== "leaving") return;
    const finish = () => {
      setStage("gone");
      setIntroPhase("done");
    };
    // Keep in step with the `lift` animation in intro.module.css. Timers rather
    // than animation events, so a window resized below the desktop breakpoint
    // mid-intro still finishes.
    const reveal = setTimeout(() => {
      document.body.style.overflow = "";
      setIntroPhase("revealing");
    }, 450);
    const done = setTimeout(finish, 450 + 700 + 50);
    return () => {
      clearTimeout(reveal);
      clearTimeout(done);
    };
  }, [stage]);

  if (stage === "gone") return null;
  return (
    <div ref={rootRef} className={`${s.curtain} ${stage === "leaving" ? s.leaving : ""}`} aria-hidden="true">
      {/* The words are the loading bar: carved in the marble, then filled with gold
          from left to right, in step with the crack running below them. */}
      <div className={s.words}>
        <Words />
        <div className={s.window}><div className={s.still}><Words gold /></div></div>
      </div>
      <div className={s.crack}>
        <div className={s.window}><div className={s.still}><div className={s.vein} /></div></div>
        <div className={s.head}>
          <span className={s.spark} />
          <span className={s.percent}>
            <span>{PERCENT.map((value) => <span key={value}>{value}</span>)}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
