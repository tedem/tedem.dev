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

/** Marks what never ends for the rule in app.css that holds it: the element, or its `::before` or `::after`. */
const hold = () =>
  endless().forEach(({ effect }) => {
    if (!(effect instanceof KeyframeEffect) || !effect.target) return;
    const part = effect.pseudoElement ?? 'element';
    const held = effect.target.getAttribute('data-held')?.split(' ') ?? [];
    if (!held.includes(part)) effect.target.setAttribute('data-held', [...held, part].join(' '));
  });

export function setMotionStopped(next: boolean) {
  stopped = next;

  if (stopped) {
    hold();
    // What comes onto the page later.
    document.addEventListener('animationstart', hold);
  } else {
    document.removeEventListener('animationstart', hold);
    document.querySelectorAll('[data-held]').forEach((element) => element.removeAttribute('data-held'));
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
