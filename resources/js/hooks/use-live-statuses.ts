import type { SiteStatus } from '@/types';
import { usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

/** The statuses still up. Each leaves a page that stays open when its day is over. */
export function useLiveStatuses(): SiteStatus[] {
  const { statuses } = usePage().props;
  // Zero until the browser's clock is read: The server has left out what was over by then.
  const [now, setNow] = useState(0);
  const live = statuses.filter(({ expiresAt }) => Date.parse(expiresAt) > now);
  const next = live.length > 0 ? Math.min(...live.map(({ expiresAt }) => Date.parse(expiresAt))) : null;

  useEffect(() => {
    if (next === null) return;

    const update = () => setNow(Date.now());
    const timer = window.setTimeout(update, Math.max(0, next - Date.now()) + 1000);
    // A tab in the background, or a computer asleep, lets the timer run late.
    document.addEventListener('visibilitychange', update);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [next]);

  return live;
}
