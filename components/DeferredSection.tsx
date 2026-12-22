"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { onIntroPhase } from "@/lib/intro";
import { whenQuiet } from "@/lib/whenQuiet";

/** Mount a heavy feature after the intro: in a quiet moment, or at the latest as it approaches the viewport. */
export function DeferredSection({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let observer: IntersectionObserver | undefined;
    const cancel = onIntroPhase("done", () => {
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        setReady(true);
        observer?.disconnect();
      }, { rootMargin: "900px 0px" });
      observer.observe(element);
    });
    const cancelQuiet = whenQuiet(() => { setReady(true); observer?.disconnect(); });
    return () => { cancel(); cancelQuiet(); observer?.disconnect(); };
  }, []);
  return <div ref={ref} className={className}>{ready ? children : null}</div>;
}
