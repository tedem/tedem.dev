import { router } from '@inertiajs/react';
import { type ComponentProps, type ReactNode, useRef, useState } from 'react';
import { Button } from '@/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from '@/ui/dialog';
import { Spinner } from '@/ui/spinner';

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The button that opens the dialog; left out when something else opens it. */
  trigger?: ReactNode;
  /** The question, naming what it's about. */
  title: string;
  /** What happens after the confirming button, and whether it can be undone. */
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** How the confirming button looks: red, unless nothing is lost by it. */
  confirmVariant?: 'destructive' | 'default';
  /** The confirmed work is running: The dialog stays until it ends. */
  busy?: boolean;
  /** Why the work failed; the dialog stays open to try again. */
  error?: string | null;
  onConfirm: () => void;
  /** Where focus goes when the trigger is gone from the page after closing. */
  fallbackFocus?: () => HTMLElement | null | undefined;
};

/**
 * Asks before something is lost or can't be taken back, in the site's own dialog instead of the browser's prompt.
 * Focus starts on "Cancel", so Return alone never does it.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  confirmVariant = 'destructive',
  busy = false,
  error,
  onConfirm,
  fallbackFocus,
}: ConfirmDialogProps) {
  const cancel = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);

  const change = (next: boolean) => {
    if (!busy) onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      {trigger && (
        <DialogTrigger
          asChild
          data-confirm-trigger=""
          // Safari doesn't focus a clicked button, so the opener is noted here.
          onClick={(event) => (opener.current = event.currentTarget)}
        >
          {trigger}
        </DialogTrigger>
      )}
      <DialogContent
        role="alertdialog"
        showCloseButton={false}
        aria-busy={busy}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          if (!trigger) opener.current = document.activeElement;
          // With very large text the dialog scrolls: It starts at the question, not at its buttons.
          cancel.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const target = opener.current?.isConnected ? opener.current : fallbackFocus?.();
          if (target instanceof HTMLElement) target.focus();
        }}
      >
        <div className="grid min-w-0 gap-2">
          <DialogTitle className="wrap-anywhere">{title}</DialogTitle>
          <DialogDescription asChild>
            <div className="grid gap-3 leading-6 text-pretty wrap-anywhere">{description}</div>
          </DialogDescription>
          {error && (
            <p role="alert" className="text-destructive text-sm font-medium">
              {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button ref={cancel} type="button" variant="secondary" disabled={busy} onClick={() => change(false)}>
            {cancelLabel}
          </Button>
          {/* aria-disabled and not disabled while busy, so the focus stays in the dialog. */}
          <Button
            type="button"
            variant={confirmVariant}
            aria-disabled={busy}
            className="aria-disabled:cursor-wait aria-disabled:opacity-60"
            onClick={() => !busy && onConfirm()}
          >
            {busy && <Spinner data-icon="inline-start" />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The same button in the rows around a deleted one, nearest first, else the page's title. */
function nearestNeighbor(rows: Element[]) {
  const row = rows.find((element) => element.isConnected);

  return row?.querySelector<HTMLElement>('[data-confirm-trigger]') ?? document.querySelector<HTMLElement>('main h1');
}

/** ConfirmRequest for what's deleted. */
export function ConfirmDelete({
  onDeleted,
  ...props
}: Omit<ComponentProps<typeof ConfirmRequest>, 'onDone'> & { action: { method: 'delete' }; onDeleted?: () => void }) {
  return <ConfirmRequest {...props} onDone={onDeleted} />;
}

/** A button that asks first, then sends the request and stays busy until it's done. */
export function ConfirmRequest({
  action,
  trigger,
  onDone,
  ...text
}: Pick<ConfirmDialogProps, 'title' | 'description' | 'confirmLabel'> & {
  action: { url: string; method: 'delete' | 'post' };
  trigger: ReactNode;
  onDone?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const neighbors = useRef<Element[]>([]);

  function send() {
    // Read before the request, while the row is still in the list.
    const row = document.querySelector('[data-confirm-trigger][data-state=open]')?.closest('li');
    const rows = row ? [...(row.parentElement?.children ?? [])] : [];
    const at = row ? rows.indexOf(row) : 0;
    neighbors.current = [...rows.slice(at + 1), ...rows.slice(0, at).reverse()];

    let done = false;

    router.visit(action.url, {
      method: action.method,
      // What else is open or half-written on the page stays.
      preserveState: true,
      preserveScroll: true,
      onStart: () => {
        setBusy(true);
        setFailed(false);
      },
      onSuccess: () => {
        done = true;
        setOpen(false);
        onDone?.();
      },
      // The dialog says so itself, in place of the router's own error window.
      onHttpException: () => false,
      onNetworkError: () => false,
      onFinish: () => {
        setBusy(false);
        setFailed(!done);
      },
    });
  }

  return (
    <ConfirmDialog
      {...text}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setFailed(false);
      }}
      trigger={trigger}
      busy={busy}
      error={failed ? "That didn't work. Check your connection and try again." : null}
      onConfirm={send}
      fallbackFocus={() => nearestNeighbor(neighbors.current)}
    />
  );
}
