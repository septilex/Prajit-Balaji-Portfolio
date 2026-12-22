import { useEffect, useRef, type RefObject } from "react";
import { onIntroPhase } from "@/lib/intro";

/**
 * Marks an element with `data-in` the first time it scrolls into view; the
 * reveal classes in globals.css animate from there. The attribute is set
 * directly, so a reveal never re-renders React. Elements with the same margin
 * share one observer. Reveals wait for the intro curtain to lift.
 */
const observers = new Map<string, IntersectionObserver>();

function observerFor(margin: string) {
  let observer = observers.get(margin);
  if (!observer) {
    observer = new IntersectionObserver((entries, self) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.in = "";
        self.unobserve(entry.target);
      }
    }, { rootMargin: margin });
    observers.set(margin, observer);
  }
  return observer;
}

export function useReveal<T extends HTMLElement>(margin = "0px 0px -12% 0px") {
  const ref = useRef<T>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = observerFor(margin);
    const cancel = onIntroPhase("revealing", () => observer.observe(element));
    return () => { cancel(); observer.unobserve(element); };
  }, [margin]);
  return ref;
}

/** Reveals every match inside `root` as it scrolls into view. Anything already on screen, or passed, stays put. */
export function useAutoReveal(root: RefObject<HTMLElement | null>, selector: string) {
  useEffect(() => {
    if (!root.current) return;
    const observer = observerFor("0px 0px -6% 0px");
    const elements = [...root.current.querySelectorAll<HTMLElement>(selector)]
      .filter((element) => element.getBoundingClientRect().top > window.innerHeight);
    elements.forEach((element) => { element.dataset.reveal = ""; observer.observe(element); });
    return () => elements.forEach((element) => { delete element.dataset.reveal; observer.unobserve(element); });
  }, [root, selector]);
}
