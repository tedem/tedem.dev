import { useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import { type RefObject, useEffect, useState } from 'react';

/*
 * The post page's sidebar, under the table of contents: how far the reader has got (a
 * percentage, the time left and a segmented bar, live as they scroll). Small and
 * monochrome, so it sits beside the text without pulling the eye away from it.
 */

/**
 * How much of the target has been scrolled past, as a whole percentage. Updates at most
 * once a frame, and only re-renders when the percentage changes.
 */
export function useReadingPercent(target: RefObject<HTMLElement | null>) {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const element = target.current;
      if (!element) return;
      const { top, height } = element.getBoundingClientRect();
      const distance = height - window.innerHeight;
      const progress = distance <= 0 ? 1 : Math.min(1, Math.max(0, -top / distance));
      setPercent(Math.round(progress * 100));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [target]);

  return percent;
}

/** Blocks in the progress meter: each stands for 5%. */
const SEGMENTS = 20;

export function ReadingMeter({ target, minutes }: { target: RefObject<HTMLElement | null>; minutes: number }) {
  const t = useMessages();
  const percent = useReadingPercent(target);
  const filled = Math.round((percent / 100) * SEGMENTS);
  const left = Math.max(1, Math.ceil(minutes * (1 - percent / 100)));
  const done = percent >= 100;

  const status = done ? t.posts.rail.done : percent === 0 ? t.posts.rail.notStarted : t.posts.rail.remaining(left);

  return (
    <section aria-labelledby="rail-reading">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="rail-reading" className="text-sm font-medium">
          {t.posts.readingProgress}
        </h2>
        <span className="font-mono text-xs tabular-nums">{percent}%</span>
      </div>

      {/* A segmented meter, like a terminal progress bar. The number above carries the value. */}
      <div aria-hidden="true" className="mt-3 grid grid-cols-20 gap-0.5">
        {Array.from({ length: SEGMENTS }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-1.5 transition-colors duration-300',
              index < filled ? (done ? 'bg-emerald-500' : 'bg-foreground') : 'bg-muted',
            )}
          />
        ))}
      </div>

      <p
        className={cn(
          'mt-3 font-mono text-xs',
          done ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground',
        )}
      >
        {status}
      </p>
    </section>
  );
}
