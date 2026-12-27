import BrandMark from '@/components/shared/brand-mark';
import LinkedText from '@/components/shared/linked-text';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/ui/dialog';
import { mailtoWithSubject, WORDMARK } from '@/content/profile';
import { type Locale, type Messages, useLocale, useMessages } from '@/i18n';
import { readPreference, writePreference } from '@/lib/preference-storage';
import { playSound } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import type { SiteStatus } from '@/types';
import { Pause, Play, Reply, X } from 'lucide-react';
import { type PointerEvent, type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from 'react';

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

const REDUCED = '(prefers-reduced-motion: reduce)';

function useReducedMotion() {
  return useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia(REDUCED);
      query.addEventListener('change', listener);
      return () => query.removeEventListener('change', listener);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

function useHiddenTab() {
  return useSyncExternalStore(
    (listener) => {
      document.addEventListener('visibilitychange', listener);
      return () => document.removeEventListener('visibilitychange', listener);
    },
    () => document.hidden,
    () => false,
  );
}

/** Keeps the focus on the card when a side of it is pressed, so the keys go on working for it. */
const keepFocus = (event: React.MouseEvent) => event.preventDefault();

/** A press longer than this pauses the story instead of moving on. */
const HOLD_MS = 220;

/** How far a finger may slip, in pixels, for its press to be a tap, and how far it goes in a swipe. */
const TAP_REACH = 10;
const SWIPE = 40;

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

/** Only the newest few: Statuses are gone after a day anyway. Kept between visits with consent. */
function writeSeen(ids: number[]) {
  writePreference('seen-statuses', JSON.stringify(ids.slice(-50)));
}

/** "three hours ago" in the page's language. */
function ago(iso: string | null, locale: Locale, now: number, t: Messages) {
  if (!iso) return '';
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'long' });
  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000);
  const parts =
    Math.abs(minutes) < 60
      ? format.formatToParts(minutes, 'minute')
      : format.formatToParts(Math.round(minutes / 60), 'hour');

  return parts.map(({ type, value }) => (type === 'integer' ? t.common.number(Number(value)) : value)).join('');
}

const control =
  'flex size-[44px] items-center justify-center rounded-full text-white/70 transition-colors outline-none hover:bg-white/10 hover:text-white active:bg-white/20 active:text-white focus-visible:ring-2 focus-visible:ring-white/60';

/** What the trigger gets: how to start the story and whether there is something new. */
export type StoryTrigger = { start: () => void; hasNew: boolean; label: string };

/**
 * The owner's statuses, played like a story: The caller draws the trigger (the header's
 * logo in a ring), this draws a full-height card that moves on by itself. Tap the right
 * side for the next one and the left for the previous, and hold to pause; arrow keys and Esc
 * work too. The time follows the length of the text, and stands still while a control inside has
 * the keyboard focus or the tab is hidden; with reduced motion only the visitor moves it. Which
 * ones were seen is remembered as a preference (lib/preference-storage.ts). Nothing renders
 * without statuses.
 */
export function StatusStory({
  statuses,
  onPlaying,
  children,
}: {
  statuses: SiteStatus[];
  /** The story opened, or closed. */
  onPlaying: (playing: boolean) => void;
  children: (trigger: StoryTrigger) => ReactNode;
}) {
  const t = useMessages();
  const locale = useLocale();
  const [open, setOpenState] = useState(false);
  const setOpen = (next: boolean) => {
    setOpenState(next);
    onPlaying(next);
  };
  const [index, setIndex] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [held, setHeld] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduced = useReducedMotion();
  const hidden = useHiddenTab();
  const paused = stopped || held || focused || hidden;
  const [seen, setSeen] = useState<number[] | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const press = useRef<{ id: number; x: number; y: number; at: number } | null>(null);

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
    setStopped(false);
    setHeld(false);
    setFocused(false);
    press.current = null;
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

  const onPress = (event: PointerEvent<HTMLButtonElement>) => {
    // A second finger doesn't take over from the first.
    if (press.current) return;
    press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, at: performance.now() };
    // The pointer takes over from the keyboard, so a control in focus no longer holds the story.
    setFocused(false);
    setHeld(true);
  };

  const letGo = (event: PointerEvent<HTMLButtonElement>) => {
    if (press.current?.id !== event.pointerId) return;
    press.current = null;
    setHeld(false);
  };

  /** A tap takes the step of its side, a swipe the one it points to; a swipe down closes the story. */
  const onRelease = (step: number) => (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    const from = press.current;
    if (from?.id !== event.pointerId) return;
    letGo(event);

    const x = event.clientX - from.x;
    const y = event.clientY - from.y;
    if (Math.hypot(x, y) < TAP_REACH) {
      if (performance.now() - from.at < HOLD_MS) go(step);
    } else if (Math.abs(x) > SWIPE && Math.abs(x) > Math.abs(y)) {
      go(x < 0 ? 1 : -1);
    } else if (y > SWIPE) {
      setOpen(false);
    }
  };

  return (
    <>
      {children({
        start,
        hasNew,
        label: `${hasNew ? t.status.openNew : t.status.open} · ${now === null ? t.status.count(statuses.length) : ago(latest.createdAt, locale, now, t)}`,
      })}

      <Dialog backCloses open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          // The card itself, not its first button: Focus on a control means someone is using it.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          onFocus={(event) =>
            setFocused(
              event.target !== event.currentTarget &&
                !event.target.hasAttribute('data-story-play') &&
                event.target.matches(':focus-visible'),
            )
          }
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') go(1);
            if (event.key === 'ArrowLeft') go(-1);
            // On a button, space presses that button.
            if (event.key === ' ' && event.target === event.currentTarget) {
              event.preventDefault();
              setStopped((value) => !value);
            }
          }}
          // Holding pauses, so a long press must not also select text or open the copy menu.
          className={cn(
            'flex h-[min(88dvh,46rem)] w-[min(94vw,26rem)] max-w-none flex-col gap-0 overflow-hidden rounded-2xl bg-neutral-950 p-0 text-white ring-white/10 select-none [-webkit-touch-callout:none] sm:max-w-none',
            current && BACKGROUNDS[current.id % BACKGROUNDS.length],
          )}
        >
          <DialogTitle className="sr-only">{t.status.title(WORDMARK)}</DialogTitle>
          <DialogDescription className="sr-only">{t.status.help}</DialogDescription>

          {/* One segment per status: full when seen, filling for the current one. */}
          <div className="flex gap-1 px-[min(1rem,5vw)] pt-4" aria-hidden="true">
            {statuses.map((status, position) => (
              <span key={status.id} className="h-0.5 flex-1 overflow-hidden bg-white/25">
                {(position < index || (reduced && position === index)) && (
                  <span className="block h-full w-full bg-white" />
                )}
                {!reduced && position === index && (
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

          {/* The controls and margins keep their size in px or by the screen: Enlarged text gets the room. */}
          <div className="flex shrink-0 items-center gap-3 px-[min(1rem,5vw)] pt-3">
            <BrandMark className="size-[32px] shrink-0 text-[12px]" />
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
              <p className="text-sm font-medium">{WORDMARK}</p>
              {current && now !== null && (
                <time dateTime={current.createdAt ?? undefined} className="text-xs text-white/60">
                  {ago(current.createdAt, locale, now, t)}
                </time>
              )}
            </div>
            <div className="relative z-10 -mr-3 flex shrink-0">
              {/* Nothing moves by itself with reduced motion, so there is nothing to pause. */}
              {!reduced && (
                <button
                  type="button"
                  data-story-play=""
                  onClick={() => setStopped((value) => !value)}
                  aria-label={stopped ? t.status.play : t.status.pause}
                  className={control}
                >
                  {stopped ? (
                    <Play className="size-[20px]" aria-hidden="true" />
                  ) : (
                    <Pause className="size-[20px]" aria-hidden="true" />
                  )}
                </button>
              )}
              <button type="button" onClick={() => setOpen(false)} aria-label={t.status.close} className={control}>
                <X className="size-[20px]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* The text is sized to the screen too, so the longest status fits a phone held sideways. */}
          <div className="relative flex min-h-0 flex-1 items-center px-[min(2rem,8vw)]">
            {/* The box stays while the text in it changes, which is what gets read out. */}
            <div aria-live="polite" className="relative w-full">
              {current && (
                <p
                  key={current.id}
                  lang={current.language}
                  className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 text-[min(1.5rem,5.2dvh,6.4vw)]/[1.3] font-medium tracking-[-0.03em] text-balance break-words whitespace-pre-line duration-500"
                >
                  {/* Over the tap zones. */}
                  <LinkedText text={current.body} newTab={t.common.opensInNewTab} className="relative z-10" />
                </p>
              )}
            </div>

            {/* Tap zones over the card: The left third goes back, the rest goes on. A long
                press pauses: no context menu (Android) and no touch gestures (touch-none), so
                the browser never takes the press over and cancels it halfway. */}
            <button
              type="button"
              aria-label={t.status.previous}
              onMouseDown={keepFocus}
              onPointerDown={onPress}
              onPointerUp={onRelease(-1)}
              onPointerLeave={letGo}
              onPointerCancel={letGo}
              onContextMenu={(event) => event.preventDefault()}
              onClick={(event) => event.detail === 0 && go(-1)}
              className="absolute inset-y-0 left-0 w-1/3 touch-none outline-none focus-visible:bg-white/5"
            />
            <button
              type="button"
              aria-label={t.status.next}
              onMouseDown={keepFocus}
              onPointerDown={onPress}
              onPointerUp={onRelease(1)}
              onPointerLeave={letGo}
              onPointerCancel={letGo}
              onContextMenu={(event) => event.preventDefault()}
              onClick={(event) => event.detail === 0 && go(1)}
              className="absolute inset-y-0 right-0 w-2/3 touch-none outline-none focus-visible:bg-white/5"
            />
          </div>

          <div className="@container shrink-0 px-[min(1rem,5vw)] pb-4">
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-white/60 @max-[15rem]:hidden">
                {!reduced && (stopped || focused ? t.status.paused : t.status.hint)}
              </p>
              <a
                href={mailtoWithSubject(t.status.replySubject)}
                className="touch-hit relative z-10 ml-auto flex h-9 shrink-0 items-center gap-2 rounded-full border border-white/20 pr-4 pl-3 text-sm font-medium text-white/85 transition-colors outline-none hover:border-white/40 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60 active:bg-white/15 active:text-white"
              >
                <Reply className="size-4" aria-hidden="true" />
                {t.status.reply}
              </a>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
