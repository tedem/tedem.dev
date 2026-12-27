import { CircleCheckIcon, InfoIcon, OctagonXIcon, TriangleAlertIcon, XIcon } from 'lucide-react';
import { Toast as ToastPrimitive } from 'radix-ui';
import { useSyncExternalStore } from 'react';
import type { FlashToast } from '@/types/ui';

type Tone = FlashToast['type'];

type Note = { id: number; message: string; tone: Tone };

let notes: Note[] = [];
let next = 1;
const listeners = new Set<() => void>();

function push(message: string, tone: Tone): void {
  // One that is still there and says the same makes room for the new one.
  notes = [...notes.filter((note) => note.message !== message || note.tone !== tone), { id: next++, message, tone }];
  listeners.forEach((listener) => listener());
}

function dismiss(id: number): void {
  notes = notes.filter((note) => note.id !== id);
  listeners.forEach((listener) => listener());
}

/** How long a note takes to leave, as its classes below say. */
const EXIT_MS = 200;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

/** A short note in the corner that leaves by itself, unless it's an error: "Profile updated.", "Could not save." */
export const toast = {
  success: (message: string) => push(message, 'success'),
  info: (message: string) => push(message, 'info'),
  warning: (message: string) => push(message, 'warning'),
  error: (message: string) => push(message, 'error'),
};

const ICONS = {
  success: CircleCheckIcon,
  info: InfoIcon,
  warning: TriangleAlertIcon,
  error: OctagonXIcon,
} satisfies Record<Tone, unknown>;

/**
 * Where the notes appear, bottom right: Render it once in a layout. Each note stays four
 * seconds, longer while the pointer is on it, and can be swiped away to the right. An error stays
 * until it's closed: It says what went wrong, and what to do about it.
 */
export function Toaster() {
  const list = useSyncExternalStore(
    subscribe,
    () => notes,
    () => notes,
  );

  return (
    <ToastPrimitive.Provider duration={4000} swipeDirection="right">
      {list.map((note) => {
        const Icon = ICONS[note.tone];

        return (
          <ToastPrimitive.Root
            key={note.id}
            data-slot="toast"
            data-type={note.tone}
            duration={note.tone === 'error' ? Infinity : undefined}
            // Taken off the list once it has left the screen; before that it would vanish without its exit.
            onOpenChange={(open) => !open && setTimeout(() => dismiss(note.id), EXIT_MS)}
            className="border-border bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-safe:data-[state=open]:slide-in-from-bottom-full data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-safe:data-[state=closed]:not-data-[swipe=end]:slide-out-to-bottom-full motion-safe:data-[swipe=end]:slide-out-to-right-full fill-mode-forwards data-[swipe=end]:animate-out data-[swipe=end]:fade-out-0 flex w-full items-center gap-2 rounded-lg border p-4 text-sm wrap-anywhere shadow-[0px_4px_12px_rgba(0,0,0,0.1)] outline-none focus-visible:shadow-[0px_4px_12px_rgba(0,0,0,0.1),0_0_0_2px_rgba(0,0,0,0.2)] data-[state=closed]:duration-200 data-[state=open]:duration-400 data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-transform data-[swipe=end]:translate-x-(--radix-toast-swipe-end-x) data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x)"
          >
            <span data-slot="toast-icon" className="flex size-4 shrink-0 items-center">
              <Icon className="size-4" />
            </span>
            <ToastPrimitive.Title className="leading-normal font-medium">{note.message}</ToastPrimitive.Title>
            {note.tone === 'error' && (
              <ToastPrimitive.Close
                aria-label="Close"
                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring touch-hit ml-auto shrink-0 rounded-sm outline-none focus-visible:ring-2"
              >
                <XIcon className="size-4" aria-hidden="true" />
              </ToastPrimitive.Close>
            )}
          </ToastPrimitive.Root>
        );
      })}
      <ToastPrimitive.Viewport
        data-slot="toast-viewport"
        className="fixed right-6 bottom-6 z-[999999999] flex w-[356px] flex-col gap-3 outline-none max-[600px]:right-4 max-[600px]:bottom-[max(1rem,env(safe-area-inset-bottom))] max-[600px]:left-4 max-[600px]:w-auto print:hidden"
      />
    </ToastPrimitive.Provider>
  );
}
