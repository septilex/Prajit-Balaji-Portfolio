"use client";

import React from "react";
import { useReveal } from "@/lib/useReveal";

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  /** Milliseconds to wait after coming into view. */
  delay?: number;
  /** Bring the direct children in one after another instead of as one block. */
  stagger?: boolean;
}

/** Fades and lifts its content in, once, as it scrolls into view. */
export function ScrollReveal({ children, className = "", delay = 0, stagger = false }: ScrollRevealProps) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`${stagger ? "reveal-group" : "reveal"} ${className}`}
      style={delay ? ({ "--reveal-delay": `${delay}ms` } as React.CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}
