import { whenSettled } from '@/lib/settled';
import { xsrfToken } from '@/lib/xsrf';
import { store } from '@/routes/posts/reads';
import { type RefObject, useEffect } from 'react';

/*
 * Reports a real read of a post: The tab has been visible on the post for a while, and
 * the reader has scrolled into it. Opening a post and leaving, or a crawler fetching
 * it, isn't a read. The server counts each reader once a day (App\Support\PostReads).
 * No cookie or storage is used here.
 */

/** How far into the article (0 to 1) the reader must have scrolled. */
const MIN_PROGRESS = 0.4;

/** Seconds of visible time needed: a quarter of the reading time, between 10 and 30. */
export function secondsToRead(minutes: number) {
  return Math.min(30, Math.max(10, Math.round(minutes * 60 * 0.25)));
}

function progress(element: HTMLElement) {
  const { top, height } = element.getBoundingClientRect();
  const distance = height - window.innerHeight;

  return distance <= 0 ? 1 : Math.min(1, Math.max(0, -top / distance));
}

export function useReadTracker(target: RefObject<HTMLElement | null>, publicId: string, minutes: number) {
  useEffect(() => {
    const needed = secondsToRead(minutes);
    let visibleSeconds = 0;
    let furthest = 0;
    let settled = false;
    let sent = false;

    const send = () => {
      sent = true;
      window.clearInterval(timer);
      fetch(store(publicId).url, {
        method: 'POST',
        headers: { Accept: 'application/json', 'X-XSRF-TOKEN': xsrfToken() },
        keepalive: true,
      }).catch(() => undefined);
    };

    const check = () => {
      if (!sent && visibleSeconds >= needed && furthest >= MIN_PROGRESS) send();
    };

    // Counts only seconds the tab is in front: A post left open in the background isn't being read.
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      visibleSeconds += 1;
      check();
    }, 1000);

    const onScroll = () => {
      // Until then, the window still stands where the page before this one was scrolled to.
      if (!settled) return;
      if (target.current) furthest = Math.max(furthest, progress(target.current));
      check();
    };

    const cancel = whenSettled(() => {
      settled = true;
      onScroll();
    });
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      cancel();
      window.clearInterval(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [target, publicId, minutes]);
}
