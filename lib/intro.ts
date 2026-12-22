// ─── Intro lifecycle ──────────────────────────────────────────────────────────
// The IntroPreloader covers the whole viewport for ~3s. Anything that
// animates or computes underneath it during that time is invisible but still
// competes with the intro for the main thread / GPU, which is what made the
// intro stutter. Components use these helpers to hold off until it's done.
//
//   "playing"   → preloader is on screen
//   "revealing" → curtain has started lifting (start hero animations now)
//   "done"      → curtain fully gone (safe to do heavy one-off work)

import { useSyncExternalStore } from "react";
import { hireMeReady } from "@/lib/hireMe";

/** The longest the curtain waits for the Hire Me animation to be prepared. */
const HIRE_ME_WAIT = 2500;

export type IntroPhase = "playing" | "revealing" | "done";

const ORDER: Record<IntroPhase, number> = { playing: 0, revealing: 1, done: 2 };

let phase: IntroPhase = "playing";
const listeners = new Set<() => void>();

export function setIntroPhase(next: IntroPhase) {
  if (ORDER[next] <= ORDER[phase]) return;
  phase = next;
  listeners.forEach((l) => l());
}

export function getIntroPhase() {
  return phase;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Runs `cb` once the intro reaches `target` (immediately if already there). Returns a cancel fn. */
export function onIntroPhase(target: IntroPhase, cb: () => void): () => void {
  if (ORDER[phase] >= ORDER[target]) {
    cb();
    return () => {};
  }
  let fired = false;
  const listener = () => {
    if (!fired && ORDER[phase] >= ORDER[target]) {
      fired = true;
      listeners.delete(listener);
      cb();
    }
  };
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// ─── Page readiness ─────────────────────────────────────────────────────────
// The intro lives outside the portfolio tree, so the portfolio reports when it
// has mounted. The curtain waits for that, then for web fonts and an idle moment.
let mounted = false;
const mountListeners = new Set<() => void>();

export function markPortfolioMounted() {
  mounted = true;
  mountListeners.forEach((l) => l());
  mountListeners.clear();
}

/** Runs `cb` once the page behind the intro has mounted and settled. Returns a cancel fn. */
export function onPortfolioReady(cb: () => void): () => void {
  let cancelled = false;
  const settle = async () => {
    await document.fonts.ready;
    if (typeof window.requestIdleCallback === "function") {
      await new Promise((resolve) => window.requestIdleCallback(resolve, { timeout: 1000 }));
    }
    // Prepared under the curtain, where its one heavy moment can't be seen, so
    // Hire Me animates from the very first click.
    await Promise.race([hireMeReady, new Promise((resolve) => setTimeout(resolve, HIRE_ME_WAIT))]);
    if (!cancelled) cb();
  };
  if (mounted) void settle();
  else mountListeners.add(settle);
  return () => {
    cancelled = true;
    mountListeners.delete(settle);
  };
}

/** Runs `cb` in browser idle time after the intro is fully done. Returns a cancel fn. */
export function afterIntroIdle(cb: () => void, timeout = 1500): () => void {
  let idleId: number | null = null;
  let timerId: ReturnType<typeof setTimeout> | null = null;
  const cancelPhase = onIntroPhase("done", () => {
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(() => cb(), { timeout });
    } else {
      timerId = setTimeout(cb, 200);
    }
  });
  return () => {
    cancelPhase();
    if (idleId !== null) window.cancelIdleCallback(idleId);
    if (timerId !== null) clearTimeout(timerId);
  };
}

/** True once the intro curtain has started lifting. False during SSR. */
export function useIntroRevealed(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => ORDER[phase] >= ORDER.revealing,
    () => false
  );
}
