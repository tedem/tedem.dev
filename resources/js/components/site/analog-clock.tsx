import { useMotionStopped } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { type CSSProperties, useEffect, useState } from 'react';

const TICKS = Array.from({ length: 60 }, (_, index) => index);

/**
 * The owner's time on a clock face. `offset` is their UTC offset in minutes (the shared
 * `time.offset` prop). The hands only appear once the browser knows the time, so the
 * prerendered page and the first client render match. The second hand moves once a
 * second, or not at all for people who prefer reduced motion or have stopped it
 * (lib/motion.ts). Decorative: The time is written out in text next to it.
 */
export function AnalogClock({
  offset,
  inverted = false,
  spin = false,
  className,
}: {
  offset: number;
  /** The other way around from the page's theme: a dark face on a light page and the other
   *  way around. The home page uses it for the visitor's own time, so it reads as a different clock. */
  inverted?: boolean;
  /** Animate the hour and minute hands to a new time (when the offset changes). */
  spin?: boolean;
  className?: string;
}) {
  const ink = inverted ? 'stroke-background' : 'stroke-foreground';
  const [now, setNow] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(true);
  const stopped = useMotionStopped();

  useEffect(() => {
    const reduced = stopped || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setSeconds(!reduced);

    let timeout: ReturnType<typeof setTimeout>;
    const step = reduced ? 60_000 : 1_000;

    const tick = () => {
      const current = Date.now();
      setNow(current);
      timeout = setTimeout(tick, step - (current % step));
    };

    tick();
    return () => clearTimeout(timeout);
  }, [stopped]);

  // The owner's wall-clock time, read with the UTC getters.
  const time = now === null ? null : new Date(now + offset * 60_000);
  const s = time?.getUTCSeconds() ?? 0;
  const m = (time?.getUTCMinutes() ?? 0) + s / 60;
  const h = ((time?.getUTCHours() ?? 0) % 12) + m / 60;

  // Hands turn around the face's center; while `spin` is on they sweep to the new time.
  const hand = (degrees: number): CSSProperties => ({
    transform: `rotate(${degrees}deg)`,
    transformBox: 'view-box',
    transformOrigin: '50% 50%',
    transition: spin ? 'transform 900ms cubic-bezier(0.65, 0, 0.35, 1)' : undefined,
  });

  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cn('overflow-visible', className)}>
      <circle
        cx="50"
        cy="50"
        r="49"
        className={cn(
          'transition-colors duration-700',
          inverted ? 'fill-foreground stroke-foreground' : 'fill-background stroke-border',
        )}
        strokeWidth="1"
      />

      {TICKS.map((tick) => {
        const hour = tick % 5 === 0;
        return (
          <line
            key={tick}
            x1="50"
            y1={hour ? 5 : 4.5}
            x2="50"
            y2={hour ? 12 : 7.5}
            transform={`rotate(${tick * 6} 50 50)`}
            className={hour ? ink : inverted ? 'stroke-background/40' : 'stroke-input'}
            strokeWidth={hour ? 1.75 : 0.75}
          />
        );
      })}

      {time && (
        <>
          <line x1="50" y1="56" x2="50" y2="27" style={hand(h * 30)} className={ink} strokeWidth="3.5" />
          <line x1="50" y1="58" x2="50" y2="15" transform={`rotate(${m * 6} 50 50)`} className={ink} strokeWidth="2" />
          {seconds && (
            <line
              x1="50"
              y1="62"
              x2="50"
              y2="11"
              transform={`rotate(${s * 6} 50 50)`}
              className={inverted ? 'stroke-orange-500' : 'stroke-brand'}
              strokeWidth="0.9"
            />
          )}
        </>
      )}

      <circle cx="50" cy="50" r="2.5" className={inverted ? 'fill-background' : 'fill-foreground'} />
      {time && seconds && <circle cx="50" cy="50" r="1.2" className={inverted ? 'fill-orange-500' : 'fill-brand'} />}
    </svg>
  );
}
