import { guardBack } from '@/lib/back-guard';
import { router } from '@inertiajs/react';

/*
 * One entry of its own in the browser's history for as long as a window is open over the page, so
 * Back closes the window and not the page under it, as in a phone's own apps. The entry is added
 * as the window opens, by the visitor's own tap: Chrome skips entries that come without one, and
 * the site with them.
 *
 * Closed in any other way, the window takes its entry with it. Followed from inside a window, a
 * link's page goes in the entry's place.
 */

/** Closes one window. */
type Close = () => void;

const windows = new Set<Close>();

/** The address the entry was added at, null without one. */
let entry: string | null = null;

/** A page was asked for that takes the entry's place. */
let leaving: string | null = null;

/** On the way back over the entry of a window that is closed already. */
let returning: { state: unknown; timer: ReturnType<typeof setTimeout> } | null = null;

let waiting: (() => void)[] = [];

function add() {
  if (windows.size === 0 || entry !== null || returning) return;
  window.history.pushState(window.history.state, '', window.location.href);
  entry = window.location.href;
}

function arrive() {
  clearTimeout(returning?.timer);
  returning = null;
  const callbacks = waiting;
  waiting = [];
  callbacks.forEach((callback) => callback());
  add();
}

/** Takes the entry away once no window needs it. */
function settle() {
  if (windows.size > 0 || entry === null || leaving) return;
  const here = window.location.href === entry;
  entry = null;
  if (!here) return;

  // The browser answers with a step back; should it never come, the next one is the visitor's.
  returning = { state: window.history.state, timer: setTimeout(arrive, 1000) };
  window.history.back();
}

/** Calls back when the address may be changed again: at once, or after the step over an entry. */
export function whenEntryGone(callback: () => void) {
  if (returning) waiting.push(callback);
  else callback();
}

/** Keeps an entry for a window until the returned function is called. */
export function holdEntry(close: Close) {
  windows.add(close);
  add();

  return () => {
    windows.delete(close);
    // Not at once: Another window, or the same one drawn anew, may be taking over.
    queueMicrotask(settle);
  };
}

if (typeof window !== 'undefined') {
  guardBack(() => {
    if (returning) {
      // The page may have changed under the window: This entry is as new as that one was.
      window.history.replaceState(returning.state, '', window.location.href);
      arrive();
      return true;
    }

    if (entry === null) return false;
    const here = window.location.href === entry;
    entry = null;
    // Back also calls off the page that was asked for; Inertia, which would do it, doesn't hear of it.
    if (leaving) {
      leaving = null;
      router.cancelAll({ prefetch: false });
    }
    windows.forEach((close) => close());
    // Several steps at once lead to another page, which is Inertia's to show.
    return here;
  });

  router.on('before', ({ detail: { visit } }) => {
    if (visit.prefetch || entry === null) return;
    // The page under the window, once more: It takes that one's place by itself.
    if (visit.url.href.split('#')[0] === window.location.href.split('#')[0]) return;
    visit.replace = true;
    leaving = visit.id;
  });

  router.on('success', () => {
    // Also a page that was asked for before the window opened: It came on top of the entry.
    if (!leaving && (entry === null || window.location.href === entry)) return;
    leaving = null;
    entry = null;
    add();
  });

  // No page came. The end of a visit that waited for a page loaded ahead isn't told by its own
  // name, so a lost connection counts for any.
  const stay = () => {
    leaving = null;
    settle();
  };
  router.on('finish', ({ detail: { visit } }) => {
    if (visit.id === leaving) stay();
  });
  router.on('networkError', () => {
    if (leaving) stay();
  });
}
