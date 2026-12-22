import { useSyncExternalStore } from "react";

/**
 * Whether the Hire Me panel is open. Kept outside React state so that opening
 * and closing re-render only the panel: as state on the page component, every
 * open and close re-rendered the whole page and delayed the animation.
 */
let open = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (open === next) return;
  open = next;
  listeners.forEach((l) => l());
}

export const openHireMe = () => set(true);
export const closeHireMe = () => set(false);
export const isHireMeOpen = () => open;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useHireMeOpen(): boolean {
  return useSyncExternalStore(subscribe, () => open, () => false);
}
