import { useSyncExternalStore } from 'react';

/**
 * The footer's switch for everything on the site that moves by itself and never ends. The endless
 * CSS animations are held here, wherever they are; what a script moves asks `useMotionStopped`.
 * What moves once, such as a window opening, goes on. It lasts until the page is loaded again:
 * The visitor's lasting wish is the system's "Reduce motion", which leaves all of it out.
 */

const listeners = new Set<() => void>();
let stopped = false;

const endless = () =>
  (document.getAnimations?.() ?? []).filter((animation) => animation.effect?.getTiming().iterations === Infinity);

const hold = () => endless().forEach((animation) => animation.pause());

export function setMotionStopped(next: boolean) {
  stopped = next;

  if (stopped) {
    hold();
    // What comes onto the page later.
    document.addEventListener('animationstart', hold);
  } else {
    document.removeEventListener('animationstart', hold);
    endless().forEach((animation) => animation.play());
  }

  listeners.forEach((listener) => listener());
}

export const isMotionStopped = () => stopped;

export function onMotionChange(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

/** Whether the visitor has stopped it; false on the server. */
export function useMotionStopped() {
  return useSyncExternalStore(onMotionChange, isMotionStopped, () => false);
}
