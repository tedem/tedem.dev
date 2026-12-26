import { holdEntry } from '@/lib/window-entry';
import { useEffect, useEffectEvent } from 'react';

/** While `open`, the browser's Back closes the window and leaves the page under it (lib/window-entry.ts). */
export function useBackCloses(open: boolean, onOpenChange: ((open: boolean) => void) | undefined) {
  const close = useEffectEvent(() => onOpenChange?.(false));

  useEffect(() => (open ? holdEntry(() => close()) : undefined), [open]);
}
