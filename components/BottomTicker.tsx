"use client";
import { tickerItems as ITEMS } from "@/lib/portfolio";

import { useRef, useState, useEffect } from "react";



/** Gold diamond separator */
function Sep() {
  return (
    <span
      aria-hidden="true"
      className="mx-6 shrink-0 text-gold text-[10px] leading-none"
      style={{ userSelect: "none" }}
    >
      ✦
    </span>
  );
}

function TickerRow({ reverse = false }: { reverse?: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = trackRef.current?.parentElement;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) =>
      setInView(entry.isIntersecting)
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const animState =
    !inView || paused ? "paused" : "running";

  return (
    <div
      className="relative flex overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div
        ref={trackRef}
        className="flex flex-nowrap whitespace-nowrap"
        style={{
          animation: `ticker-scroll ${reverse ? "55s" : "45s"} linear infinite ${reverse ? "reverse" : "normal"}`,
          animationPlayState: animState,
          willChange: "transform",
        }}
      >
        {/* Two identical copies — seamless loop */}
        {[0, 1].map((copy) => (
          <span key={copy} className="flex items-center">
            {ITEMS.map((item, i) => (
              <span key={`${copy}-${i}`} className="flex items-center">
                <span
                  className="font-researcher text-[10px] font-bold uppercase tracking-[0.3em] text-white/85 whitespace-nowrap"
                >
                  {item}
                </span>
                <Sep />
              </span>
            ))}
          </span>
        ))}
      </div>
      {/* The ends fade into the strip's own colour: a mask over a moving layer is redrawn every frame. */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[6%] bg-gradient-to-r from-[#14181c] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[6%] bg-gradient-to-l from-[#14181c] to-transparent" />
    </div>
  );
}

/**
 * BottomTicker — full-width black strip with two counter-scrolling rows of
 * tech stack items separated by gold diamond separators.
 */
export function BottomTicker() {
  return (
    <div
      className="w-full overflow-hidden"
      style={{
        background: "#14181c",
        borderTop: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      <style>{`
        @keyframes ticker-scroll {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
      `}</style>

      {/* Row 1 */}
      <div className="py-2.5">
        <TickerRow />
      </div>
    </div>
  );
}
