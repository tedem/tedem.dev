import { takeFollowedVisit } from '@/lib/followed-visit';
import { router } from '@inertiajs/react';
import { useEffect, useEffectEvent } from 'react';

/**
 * Says that the site couldn't be reached, when it's about something the person did. A form that
 * says so itself keeps the event from getting here (`onNetworkError` returning false).
 */
export function useConnectionErrors(say: (message: string) => void) {
  const onError = useEffectEvent(() => {
    const visit = takeFollowedVisit();
    if (!visit) return;

    say(
      visit.method === 'get'
        ? "The site can't be reached. Check your connection and try again."
        : "The site can't be reached, so this may not have been saved. Check your connection and try again.",
    );
  });

  useEffect(() => router.on('networkError', () => onError()), []);
}
