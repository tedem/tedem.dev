import { useMessages } from '@/i18n';
import { takeFollowedVisit } from '@/lib/followed-visit';
import { dismissNotice, notify, useNotice } from '@/lib/notice';
import { router } from '@inertiajs/react';
import { CircleAlert } from 'lucide-react';
import { useEffect } from 'react';

/** How long a note stays, in milliseconds. */
const STAY = 6000;

/**
 * A short note over the page's lower edge, above the phone's tab bar, that leaves by itself
 * (lib/notice.ts). It also speaks up when a link was followed without a connection, which would
 * otherwise do nothing at all. The live region is always there, so screen readers hear of it.
 */
export function Notice() {
  const t = useMessages();
  const notice = useNotice();
  const id = notice?.id;

  useEffect(
    () =>
      router.on('networkError', () => {
        // A page that was only being loaded ahead isn't missed by anyone. The event isn't canceled:
        // Inertia still has to forget the request, or the link would wait for it forever.
        if (takeFollowedVisit()) notify(t.common.offline);
      }),
    [t],
  );

  useEffect(() => {
    if (id === undefined) return;
    const timer = setTimeout(() => dismissNotice(id), STAY);
    return () => clearTimeout(timer);
  }, [id]);

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+88px)] z-[60] flex justify-center md:bottom-6 print:hidden"
    >
      {notice && (
        <p
          key={notice.id}
          className="bg-foreground text-background motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl px-4 py-3 text-sm/5 font-medium shadow-lg"
        >
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          {notice.text}
        </p>
      )}
    </div>
  );
}
