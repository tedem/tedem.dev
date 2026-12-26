import { RollingDigits } from '@/components/site/rolling-digits';
import { useMessages } from '@/i18n';
import { type RefObject, useEffect, useState } from 'react';

/*
 * The post page's sidebar, under the table of contents: how far the reader has gotten (a
 * percentage, the time left, and a line, live as they scroll). Monochrome, so it sits
 * beside the text without pulling the eye away from it.
 */

/** Where the text starts being read: under the site header, in px. */
const READING_TOP = 96;

/**
 * How much of a post's text has been read, from 0 (its top reaches the header) to 1 (its end
 * enters the window). Null when the text fits the window, or all but fits: Then there is no
 * progress to speak of, and every part that shows it stays away.
 */
export function readingProgress(text: HTMLElement) {
  const { top, height } = text.getBoundingClientRect();
  const room = window.innerHeight - READING_TOP;
  const distance = height - room;

  return distance < room / 4 ? null : Math.min(1, Math.max(0, (READING_TOP - top) / distance));
}

/**
 * The same as a whole percentage. Updates at most once a frame, and only re-renders when the
 * percentage changes. Until it's measured, a post of a minute counts as one that fits, so
 * the meter doesn't flash on short posts.
 */
export function useReadingPercent(target: RefObject<HTMLElement | null>, minutes: number) {
  const [percent, setPercent] = useState<number | null>(minutes > 1 ? 0 : null);

  useEffect(() => {
    const element = target.current;
    if (!element) return;
    let frame = 0;

    const update = () => {
      frame = 0;
      const progress = readingProgress(element);
      setPercent(progress === null ? null : Math.round(progress * 100));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    // Pictures and fonts that load late change the text's height.
    const observer = new ResizeObserver(schedule);
    observer.observe(element);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [target]);

  return percent;
}

/**
 * How far the reader has gotten, in the rail's style: the heading a small label like the
 * other details, the percentage set large, the time left beside it, and a hairline that fills.
 */
export function ReadingMeter({ percent, minutes }: { percent: number; minutes: number }) {
  const t = useMessages();
  const left = Math.max(1, Math.ceil(minutes * (1 - percent / 100)));
  const done = percent >= 100;

  const status = done ? t.posts.rail.done : percent === 0 ? t.posts.rail.notStarted : t.posts.rail.remaining(left);

  return (
    <section aria-labelledby="rail-reading">
      <h2 id="rail-reading" className="text-muted-foreground mb-4 text-xs font-medium">
        {t.posts.readingProgress}
      </h2>

      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <p className="text-[2rem] leading-none font-medium tracking-[-0.04em] tabular-nums">
          <RollingDigits value={String(percent)} />
          <span className="text-muted-foreground ml-0.5 text-base tracking-normal">%</span>
        </p>
        <p className="text-muted-foreground text-sm/5 whitespace-nowrap">{status}</p>
      </div>

      {/* The number above carries the value; the line only shows it. */}
      <div aria-hidden="true" className="bg-border relative mt-4 h-px rounded-full">
        <div
          className="bg-foreground absolute -top-px left-0 h-[3px] rounded-full transition-[width] duration-200 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
    </section>
  );
}
