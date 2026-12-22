"use client";

import { useReveal } from "@/lib/useReveal";
import { GOLD_INK, INK_SOFT } from "@/lib/theme";

// ─── AnimatedHeroHeading ──────────────────────────────────────────────────────
// Renders a multi-line hero heading in the Syed Moinuddin editorial style:
//   • Syne 800 weight (applied via font-syne Tailwind class or inline var)
//   • Uppercase dramatic presentation
//   • Line-by-line overflow-hidden reveal, translateY stagger
//   • Tight line-height, strong negative letter-spacing

interface AnimatedHeroHeadingProps {
  lines: string[];
  className?: string;
  // Optional per-word highlight: if any word matches, it gets gold treatment
  accentWords?: string[];
}

export function AnimatedHeroHeading({
  lines,
  className = "",
  accentWords = [],
}: AnimatedHeroHeadingProps) {
  const ref = useReveal<HTMLDivElement>();

  const accentSet = new Set(accentWords.map((w) => w.toUpperCase()));

  return (
    <div ref={ref} className={`select-none ${className}`}>
      {lines.map((line, lineIdx) => {
        // Split into words so we can accent individual ones
        const words = line.split(" ");
        return (
          // overflow-hidden is the key — it clips the translate-Y travel
          // We add a tiny bit of negative margin and positive padding so wide glyphs don't clip at the right edge
          <div key={lineIdx} className="overflow-hidden -mr-4 -mb-2">
            <div
              className="line-rise flex flex-wrap pr-4 pb-2"
              style={{
                "--i": lineIdx,
                // Critical: Syne 800 for the big editorial feel
                fontFamily: "var(--next-font-syne), 'Cabinet Grotesk', system-ui, sans-serif",
                fontWeight: 800,
                fontSize: "clamp(1.8rem, 3.35vw, 3.45rem)",
                lineHeight: 1.05,
                letterSpacing: "-0.02em",
                textTransform: "uppercase",
                whiteSpace: "nowrap",
              } as React.CSSProperties}
            >
              {words.map((word, wordIdx) => {
                const bare = word.replace(/[^A-Za-z]/g, "").toUpperCase();
                const isAccent = accentSet.has(bare);
                const punctuation = word.match(/[^A-Za-z]+$/)?.[0] ?? "";
                const root = word.replace(/[^A-Za-z]+$/, "");

                return (
                  <span
                    key={wordIdx}
                    className="mr-[0.18em] last:mr-0"
                    style={{
                      color: isAccent ? GOLD_INK : INK_SOFT,
                    }}
                  >
                    {root}
                    {punctuation && (
                      <span style={{ color: INK_SOFT }}>{punctuation}</span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
