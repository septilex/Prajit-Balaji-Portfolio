import { onIntroPhase } from "@/lib/intro";

/**
 * Runs heavy one-off jobs (building the 3D scenes, preparing the Hire Me panel)
 * one at a time, after the intro, in a moment when the visitor isn't scrolling
 * or moving the pointer. Done mid-scroll, each of these would show as a hitch.
 */
const QUIET_MS = 500;
const queue: (() => void)[] = [];
let lastInput = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let listening = false;

function check() {
  timer = undefined;
  if (!queue.length) return;
  const wait = lastInput + QUIET_MS - performance.now();
  if (wait > 0) { timer = setTimeout(check, wait); return; }
  const run = () => {
    if (performance.now() - lastInput >= QUIET_MS) queue.shift()?.();
    if (queue.length) timer = setTimeout(check, 350);
  };
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run, { timeout: 1500 });
  else run();
}

export function whenQuiet(job: () => void): () => void {
  if (!listening) {
    listening = true;
    const note = () => { lastInput = performance.now(); };
    for (const type of ["wheel", "scroll", "pointermove", "touchmove", "keydown"]) window.addEventListener(type, note, { passive: true });
  }
  const cancelPhase = onIntroPhase("done", () => {
    queue.push(job);
    timer ??= setTimeout(check, QUIET_MS);
  });
  return () => {
    cancelPhase();
    const index = queue.indexOf(job);
    if (index >= 0) queue.splice(index, 1);
  };
}
