/*
 * Lets a page hold back the browser's Back and Forward buttons (the post editor, with unsaved
 * text). Listeners on the window run in the order they were added, whatever their options say,
 * so this one has to be there before Inertia's: app.tsx imports it first.
 */

/** Returns true when it took care of the step itself, and Inertia shouldn't hear of it. */
type Guard = () => boolean;

let guard: Guard | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', (event) => {
    if (guard?.()) event.stopImmediatePropagation();
  });
}

/** Asks `next` about every step back or forward until the returned function is called. */
export function guardBack(next: Guard) {
  guard = next;

  return () => {
    if (guard === next) guard = null;
  };
}
