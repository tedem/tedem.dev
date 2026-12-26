/*
 * Lets a part of the page hold back the browser's Back and Forward buttons: the post editor with
 * unsaved text, or a window that Back closes (window-entry.ts). Listeners on the window run in
 * the order they were added, whatever their options say, so this one has to be there before
 * Inertia's: app.tsx imports it first.
 */

/** Returns true when it took care of the step itself, and Inertia shouldn't hear of it. */
type Guard = () => boolean;

/** The newest is asked first. */
let guards: Guard[] = [];

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', (event) => {
    if (guards.toReversed().some((guard) => guard())) event.stopImmediatePropagation();
  });
}

/** Asks `next` about every step back or forward until the returned function is called. */
export function guardBack(next: Guard) {
  guards = [...guards, next];

  return () => {
    guards = guards.filter((guard) => guard !== next);
  };
}
