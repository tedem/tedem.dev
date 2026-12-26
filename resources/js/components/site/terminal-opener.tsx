import { isApple } from '@/lib/platform';
import { type ComponentType, useEffect, useRef, useState } from 'react';

/** Dispatch this on `window` to open the terminal (the footer's button does). */
export const OPEN_TERMINAL_EVENT = 'tedem:open-terminal';

const openTerminal = (tryAven: boolean) =>
  window.dispatchEvent(new CustomEvent(OPEN_TERMINAL_EVENT, { detail: { tryAven } }));

/** Opens the terminal on a fresh screen in Aven's own folder, with `gs` run ("Try Aven" on /projects). */
export const tryAven = () => openTerminal(true);

/** What takes text, unlike a radio or a slider. */
const TEXT_FIELDS =
  'textarea, [contenteditable="true"], input:not([type="radio"], [type="checkbox"], [type="range"], [type="button"], [type="submit"])';

/** ⌘K / Ctrl+K anywhere but in another text field than the terminal's `own`. */
export function isTerminalKey(event: KeyboardEvent, own: Element | null = null) {
  // On a Mac, Ctrl+K cuts to the end of the line.
  if (event.key.toLowerCase() !== 'k' || !(isApple() ? event.metaKey : event.ctrlKey)) return false;
  const { target } = event;

  return target === own || !(target instanceof Element && target.matches(TEXT_FIELDS));
}

/**
 * Stands in for the terminal (terminal.tsx) until someone first asks for it, so that a page
 * doesn't bring it for everyone. It then fetches it, puts it in place, and asks it again.
 */
export function TerminalOpener() {
  const [Terminal, setTerminal] = useState<ComponentType | null>(null);
  /** The last request while the terminal was on its way: whether it was "Try Aven". */
  const asked = useRef<boolean | null>(null);

  useEffect(() => {
    // By now the terminal listens itself: Its effects run before this one.
    if (Terminal) {
      if (asked.current !== null) openTerminal(asked.current);
      asked.current = null;
      return;
    }

    const ask = (aven: boolean) => {
      asked.current = aven;
      import('@/components/site/terminal').then(
        (module) => setTerminal(() => module.Terminal),
        // Without a connection nothing opens; the next request tries again.
        () => undefined,
      );
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTerminalKey(event)) return;
      event.preventDefault();
      ask(false);
    };
    const onOpen = (event: Event) => ask(event instanceof CustomEvent && event.detail?.tryAven === true);

    document.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_TERMINAL_EVENT, onOpen);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_TERMINAL_EVENT, onOpen);
    };
  }, [Terminal]);

  return Terminal && <Terminal />;
}
