"use client";

import React from "react";
import { useReveal } from "@/lib/useReveal";

// ─── WordReveal ───────────────────────────────────────────────────────────────
// Staggers a heading in word by word: each word rises from behind the baseline
// as the heading enters the viewport, once. CSS transforms only.

interface WordRevealProps {
  text: string;
  /** Optional trailing accent phrase, rendered in the accent color. */
  accentText?: string;
  className?: string;
  accentClassName?: string;
}

export function WordReveal({
  text,
  accentText,
  className = "",
  accentClassName = "gold-text",
}: WordRevealProps) {
  const words = [
    ...text.split(" ").filter(Boolean).map((w) => ({ w, accent: false })),
    ...(accentText
      ? accentText.split(" ").filter(Boolean).map((w) => ({ w, accent: true }))
      : []),
  ];

  const ref = useReveal<HTMLHeadingElement>();
  const cleanedClassName = className.replace(/\bfont-display\b/g, "").trim();

  return (
    <h2 ref={ref} className={`${cleanedClassName} font-syne uppercase`}>
      {words.map((item, i) => {
        const upperWord = item.w.toUpperCase();
        const first = upperWord.charAt(0);
        const rest = upperWord.slice(1);
        
        return (
          <React.Fragment key={i}>
            {/* The slot clips the travel; its padding keeps tall glyphs whole. */}
            <span className={`-my-[0.15em] -mx-[0.06em] inline-block overflow-hidden px-[0.06em] py-[0.15em] align-bottom ${item.accent ? "" : "text-[0.7em]"}`}>
              <span className={`line-rise inline-block ${item.accent ? accentClassName : ""}`} style={{ "--i": i * 0.6 } as React.CSSProperties}>
                <span className="text-[1.25em]">{first}</span>{rest}
              </span>
            </span>
            {i < words.length - 1 ? " " : null}
          </React.Fragment>
        );
      })}
    </h2>
  );
}
