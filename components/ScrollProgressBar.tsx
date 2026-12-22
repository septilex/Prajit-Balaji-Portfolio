"use client";

import { useEffect, useRef } from "react";
import { scrollFallback } from "@/lib/scrollFallback";

export function ScrollProgressBar() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => scrollFallback(() => {
    const root = document.documentElement;
    if (ref.current) ref.current.style.transform = `scaleX(${root.scrollTop / Math.max(1, root.scrollHeight - root.clientHeight)})`;
  }), []);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="scroll-progress fixed left-0 top-0 z-[60] h-[2px] w-full bg-gradient-to-r from-[#805823] via-gold to-[#a87530]"
    />
  );
}
