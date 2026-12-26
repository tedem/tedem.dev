import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { guardBack } from '@/lib/back-guard';
import { logout } from '@/routes';
import { router, usePage } from '@inertiajs/react';
import type { GlobalEvent } from '@inertiajs/core';
import { useEffect, useEffectEvent, useId, useRef, useState, useSyncExternalStore } from 'react';

/**
 * Asks before leaving with unsaved changes: Following a link inside the admin, logging out, or
 * going back or forward opens the dialog, and going on repeats that step. Closing or reloading
 * the tab can only show the browser's own prompt. Saving and deleting aren't leaving.
 */
export function UnsavedChangesGuard({
  dirty,
  version,
  description,
  isSaving = () => true,
  onDiscard,
}: {
  dirty: boolean;
  /** Of what is saved: Each save gives the page another history entry to go back to. */
  version: unknown;
  /** What would be lost. */
  description: string;
  /** Whether what's unsaved is on its way when a load nobody was asked about begins. */
  isSaving?: () => boolean;
  onDiscard?: () => void;
}) {
  const [step, setStep] = useState<GlobalEvent<'before'>['detail']['visit'] | 'history' | null>(null);
  const [open, setOpen] = useState(false);
  const leaving = useRef(false);

  // Right after a release, Inertia loads the next page from scratch instead of calling onSuccess.
  // On a way that was asked about, or for a save of this text, nothing is left to ask. For
  // anything else, such as deleting another item, the browser's own prompt asks.
  const leftByLoad = useEffectEvent(() => {
    if (leaving.current) onDiscard?.();
    else if (!isSaving()) return;
    leaving.current = true;
  });
  useEffect(() => router.on('location', () => leftByLoad()), []);

  // On the layout, it stays for the next page, and asks there again.
  useEffect(() => router.on('navigate', () => void (leaving.current = false)), []);

  useEffect(() => {
    if (!dirty) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!leaving.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    const removeRouterGuard = router.on('before', (event) => {
      const next = event.detail.visit;
      const leaves = next.method === 'get' || next.url.pathname === logout().url;
      // Right after a release too, a change to something else leaves the text here (HandleInertiaRequests).
      if (!leaves) next.headers = { ...next.headers, 'X-Stay-On-Page': 'true' };
      // Hovering a menu link only loads it ahead, and a page brought up to date stays.
      if (!leaves || next.prefetch || next.async || leaving.current) return;

      setStep(next);
      setOpen(true);
      return false;
    });

    // Back and forward can't be refused: By now the browser is on the other entry. The editor's
    // goes on top of it again before Inertia hears of it, which leaves the other one a step
    // behind, whichever way it was.
    const { pathname, search, href } = window.location;
    const entry: unknown = window.history.state;
    const removeBackGuard = guardBack(() => {
      const { location } = window;
      if (leaving.current || (location.pathname === pathname && location.search === search)) return false;

      window.history.pushState(entry, '', href);
      setStep('history');
      setOpen(true);
      return true;
    });

    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      removeBackGuard();
      removeRouterGuard();
    };
  }, [dirty, version]);

  function leave() {
    if (!step) return;

    leaving.current = true;
    setOpen(false);

    if (step === 'history') {
      onDiscard?.();
      window.history.back();
      return;
    }

    router.visit(step.url, {
      method: step.method,
      data: step.data,
      preserveScroll: step.preserveScroll,
      preserveState: step.preserveState,
      replace: step.replace,
      // Only once it's gone: Without a connection the text is still here.
      onSuccess: onDiscard,
      // Still here, for example without a connection: Ask again next time.
      onFinish: () => (leaving.current = false),
    });
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      title="Leave without saving?"
      description={description}
      confirmLabel="Discard changes"
      cancelLabel="Keep editing"
      onConfirm={leave}
    />
  );
}

/** The forms with unsaved text, and whether each is being sent. */
const halfWritten = new Map<string, boolean>();
const listeners = new Set<() => void>();

function note(id: string, sending: boolean | null) {
  if (sending === null) halfWritten.delete(id);
  else halfWritten.set(id, sending);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

/** Inside a form: While `dirty`, leaving the page asks first (HalfWrittenGuard). */
export function HalfWritten({ dirty, sending }: { dirty: boolean; sending: boolean }) {
  const id = useId();

  useEffect(() => {
    if (!dirty) return;
    note(id, sending);

    return () => note(id, null);
  }, [id, dirty, sending]);

  return null;
}

/** One for every form of a page, however many are open: Two would ask twice. */
export function HalfWrittenGuard() {
  const dirty = useSyncExternalStore(
    subscribe,
    () => halfWritten.size > 0,
    () => false,
  );

  return (
    <UnsavedChangesGuard
      dirty={dirty}
      version={usePage().props}
      description="What you wrote on this page isn't saved and will be lost."
      isSaving={() => halfWritten.size > 0 && [...halfWritten.values()].every(Boolean)}
    />
  );
}
