import React from "react";

// ─── ElasticHeroTitle ─────────────────────────────────────────────────────────
// Renders "PRAJIT BALAJI", standing still: the first name in ink, the surname
// in brushed gold.

interface ElasticHeroTitleProps {
  className?: string;
  style?: React.CSSProperties;
}

const TITLE_CHARS = "PRAJIT BALAJI".split("");
const SURNAME_START = TITLE_CHARS.indexOf(" ") + 1;

export function ElasticHeroTitle({ className, style }: ElasticHeroTitleProps) {
  return (
    <h1 className={className} style={style}>
      {TITLE_CHARS.map((ch, i) => {
        if (ch === " ") {
          // Phones: break the name onto two lines (PRAJIT / BALAJI).
          // md+: the original single line with a 0.3em gap.
          return (
            <React.Fragment key={i}>
              <br className="md:hidden" />
              <span className="hidden md:inline-block" style={{ width: "0.3em" }}>
                &nbsp;
              </span>
            </React.Fragment>
          );
        }
        return (
          <span
            key={i}
            className={i >= SURNAME_START ? "gold-text" : undefined}
            style={{
              display: "inline-block",
              position: "relative",
              verticalAlign: "top",
              // Widens the painted area, so the metal covers each glyph's
              // overhang. The negative margins cancel it, so the spacing
              // stays identical to plain text.
              padding: "0.2em 0.12em",
              margin: "-0.2em -0.12em",
            }}
          >
            {ch}
          </span>
        );
      })}
    </h1>
  );
}
