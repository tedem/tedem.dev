import { isApple } from '@/lib/platform';
import { useSyncExternalStore } from 'react';

const never = () => () => {};

/** Whether to show Apple's keys. The server can't know, and draws them; the browser corrects it. */
export function useIsApple() {
  return useSyncExternalStore(never, isApple, () => true);
}
