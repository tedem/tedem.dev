import BrandMark from '@/components/shared/brand-mark';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/ui/dialog';
import { mailtoWithSubject, WORDMARK } from '@/content/profile';
import { type Locale, useLocale, useMessages } from '@/i18n';
import { readPreference, writePreference } from '@/lib/preference-storage';
import { playSound } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import type { SiteStatus } from '@/types';
import { Reply, X } from 'lucide-react';
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';

/** How long a status stays: a moment to take it in, then about 200 words a minute, within limits. */
const SETTLE_MS = 2500;
const WORD_MS = 300;
const MIN_MS = 6000;
const MAX_MS = 30_000;

/** Long words count for more than one, so the time also holds for Turkish. */
function readingTime(text: string) {
  const words = Math.max(text.trim().split(/\s+/).length, text.length / 7);

  return Math.round(Math.min(MAX_MS, Math.max(MIN_MS, SETTLE_MS + words * WORD_MS)));
}

/** A press longer than this pauses the story instead of moving on. */
const HOLD_MS = 220;

/** One quiet background per status, picked by its id so it stays the same. */
const BACKGROUNDS = [
  'bg-[radial-gradient(120%_80%_at_0%_0%,#1f3b2d,transparent_60%),radial-gradient(100%_80%_at_100%_100%,#13233d,transparent_60%)]',
  'bg-[radial-gradient(120%_80%_at_100%_0%,#2b1f3d,transparent_60%),radial-gradient(100%_80%_at_0%_100%,#1c2f2b,transparent_60%)]',
  'bg-[radial-gradient(120%_80%_at_50%_0%,#3a2a17,transparent_60%),radial-gradient(100%_80%_at_50%_100%,#1a1a2e,transparent_60%)]',
];

function readSeen(): number[] {
  try {
    const value: unknown = JSON.parse(readPreference('seen-statuses') ?? '[]');
    return Array.isArray(value) ? value.filter((id): id is number => typeof id === 'number') : [];
  } catch {
    return [];
  }
}

/** Only the newest few: statuses are gone after a day anyway. Kept between visits with consent. */
function writeSeen(ids: number[]) {
  writePreference('seen-statuses', JSON.stringify(ids.slice(-50)));
}

/** "3 hours ago" in the page's language. */
function ago(iso: string | null, locale: Locale, now: number) {
  if (!iso) return '';
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });
  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000);
  return Math.abs(minutes) < 60 ? format.format(minutes, 'minute') : format.format(Math.round(minutes / 60), 'hour');
}

/** What the trigger gets: how to start the story and whether there is something new. */
export type StoryTrigger = { start: () => void; hasNew: boolean; label: string };

/**
 * The owner's statuses, played like a story: the caller draws the trigger (the header's
 * logo in a ring), this draws a full-height card that moves on by itself. Tap the right
 * side for the next one and the left for the previous, hold to pause, arrow keys and Esc
 * work too. The time follows the length of the text. Which ones were seen is remembered as a
 * preference (lib/preference-storage.ts). Nothing renders without statuses.
 */
export function StatusStory({
  statuses,
  children,
}: {
  statuses: SiteStatus[];
  children: (trigger: StoryTrigger) => ReactNode;
}) {
  const t = useMessages();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState<number[] | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const pressedAt = useRef(0);

  useEffect(() => {
    setSeen(readSeen());
    setNow(Date.now());
  }, []);

  const current = statuses[index] as SiteStatus | undefined;

  // Mark each status seen as it comes on screen.
  useEffect(() => {
    if (!open || !current) return;
    setSeen((ids) => {
      const list = ids ?? [];
      if (list.includes(current.id)) return list;
      const next = [...list, current.id];
      writeSeen(next);
      return next;
    });
  }, [open, current]);

  if (statuses.length === 0) return null;

  const unseen = seen === null ? statuses : statuses.filter((status) => !seen.includes(status.id));
  const hasNew = unseen.length > 0;
  const latest = statuses[statuses.length - 1];

  const start = () => {
    const first = statuses.findIndex((status) => unseen.includes(status));
    setIndex(first === -1 ? 0 : first);
    setPaused(false);
    setNow(Date.now());
    setOpen(true);
    playSound('click');
  };

  const go = (step: number) => {
    const next = index + step;
    if (next < 0) return setIndex(0);
    if (next >= statuses.length) return setOpen(false);
    setIndex(next);
    playSound('tick');
  };

  const onPress = () => {
    pressedAt.current = performance.now();
    setPaused(true);
  };

  const onRelease = (step: number) => (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setPaused(false);
    if (performance.now() - pressedAt.current < HOLD_MS) go(step);
  };

  return (
    <>
      {children({
        start,
        hasNew,
        label: `${hasNew ? t.status.openNew : t.status.open} · ${now === null ? t.status.count(statuses.length) : ago(latest.createdAt, locale, now)}`,
      })}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') go(1);
            if (event.key === 'ArrowLeft') go(-1);
            if (event.key === ' ') {
              event.preventDefault();
              setPaused((value) => !value);
            }
          }}
          // Holding pauses, so a long press must not also select text or open the copy menu.
          className={cn(
            'flex h-[min(88dvh,46rem)] w-[min(94vw,26rem)] max-w-none flex-col gap-0 overflow-hidden rounded-[2rem] bg-neutral-950 p-0 text-white ring-white/10 select-none [-webkit-touch-callout:none] sm:max-w-none',
            current && BACKGROUNDS[current.id % BACKGROUNDS.length],
          )}
        >
          <DialogTitle className="sr-only">{t.status.title(WORDMARK)}</DialogTitle>
          <DialogDescription className="sr-only">{t.status.help}</DialogDescription>

          {/* One segment per status: full when seen, filling for the current one. */}
          <div className="flex gap-1 px-3 pt-3" aria-hidden="true">
            {statuses.map((status, position) => (
              <span key={status.id} className="h-0.5 flex-1 overflow-hidden bg-white/25">
                {position < index && <span className="block h-full w-full bg-white" />}
                {position === index && (
                  <span
                    key={`${status.id}-${open}`}
                    onAnimationEnd={() => go(1)}
                    style={{
                      animationDuration: `${readingTime(status.body)}ms`,
                      animationPlayState: paused ? 'paused' : 'running',
                    }}
                    className="block h-full w-full origin-left animate-[story-progress_linear_forwards] bg-white"
                  />
                )}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-3 px-4 pt-3">
            <BrandMark className="size-8 text-xs" />
            <p className="text-sm font-medium">{WORDMARK}</p>
            {current && now !== null && (
              <time dateTime={current.createdAt ?? undefined} className="text-xs text-white/60">
                {ago(current.createdAt, locale, now)}
              </time>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.status.close}
              className="relative z-10 ml-auto flex size-8 items-center justify-center text-white/70 transition-colors outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative flex flex-1 items-center px-8">
            {current && (
              <p
                key={current.id}
                aria-live="polite"
                className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 relative w-full text-[1.625rem]/[1.3] font-medium tracking-[-0.03em] text-balance break-words whitespace-pre-line duration-500"
              >
                {current.body}
              </p>
            )}

            {/* Tap zones over the card: the left third goes back, the rest goes on. A long
                press pauses: no context menu (Android) and no touch gestures (touch-none), so
                the browser never takes the press over and cancels it halfway. */}
            <button
              type="button"
              aria-label={t.status.previous}
              onPointerDown={onPress}
              onPointerUp={onRelease(-1)}
              onPointerLeave={() => setPaused(false)}
              onPointerCancel={() => setPaused(false)}
              onContextMenu={(event) => event.preventDefault()}
              onClick={(event) => event.detail === 0 && go(-1)}
              className="absolute inset-y-0 left-0 w-1/3 touch-none outline-none focus-visible:bg-white/5"
            />
            <button
              type="button"
              aria-label={t.status.next}
              onPointerDown={onPress}
              onPointerUp={onRelease(1)}
              onPointerLeave={() => setPaused(false)}
              onPointerCancel={() => setPaused(false)}
              onContextMenu={(event) => event.preventDefault()}
              onClick={(event) => event.detail === 0 && go(1)}
              className="absolute inset-y-0 right-0 w-2/3 touch-none outline-none focus-visible:bg-white/5"
            />
          </div>

          <div className="flex items-center justify-between gap-4 px-4 pb-4">
            <p className="text-xs text-white/60">{paused ? t.status.paused : t.status.hint}</p>
            <a
              href={mailtoWithSubject(t.status.replySubject)}
              className="relative z-10 flex h-9 items-center gap-2 rounded-full border border-white/20 px-3.5 text-sm font-medium text-white/85 transition-colors outline-none hover:border-white/40 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Reply className="size-4" aria-hidden="true" />
              {t.status.reply}
            </a>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
