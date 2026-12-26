import { useSyncExternalStore } from 'react';

/*
 * One short note to the visitor at a time, for what went wrong without a place of its own on
 * the page: a link that couldn't be opened, or text that couldn't be copied. Drawn by
 * components/site/notice.tsx.
 */

export type Notice = { id: number; text: string };

let current: Notice | null = null;
let next = 1;
const listeners = new Set<() => void>();

function set(notice: Notice | null) {
  current = notice;
  listeners.forEach((listener) => listener());
}

/** Shows a note in place of the one before it. */
export const notify = (text: string) => set({ id: next++, text });

/** Takes a note away, unless another has come since. */
export function dismissNotice(id: number) {
  if (current?.id === id) set(null);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useNotice = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
