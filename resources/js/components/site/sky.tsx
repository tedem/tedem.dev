import { cn } from '@/lib/utils';

/*
 * The sky over the owner's city, at the hour the clock shows (home/day.tsx,
 * pages/site/contact.tsx). Decorative, as the card says the time in words, and still for those
 * who prefer less motion. It lies behind its card, which needs `relative isolate overflow-hidden`.
 */

const tint = (color: string, strength: number) => `color-mix(in oklab, ${color} ${strength}%, transparent)`;

const SUNRISE = 6;
const SUNSET = 20;

/** The light at each part of the day: from the top right corner, then low on the left. */
const SKIES = {
  night: ['#6366f1', '#1e3a8a'],
  dawn: ['#fb7185', '#f59e0b'],
  day: ['#38bdf8', '#7dd3fc'],
  dusk: ['#f97316', '#a855f7'],
} as const;

function partOfDay(hour: number): keyof typeof SKIES {
  if (hour < SUNRISE || hour >= SUNSET) return 'night';
  if (hour < 9) return 'dawn';
  return hour < 17 ? 'day' : 'dusk';
}

/** Stars around the moon's path: x, y, and radius in the arc's drawing, and when each twinkles. */
const STARS = [
  [18, 14, 1, 0],
  [44, 40, 0.8, 1.4],
  [70, 34, 1.1, 2.6],
  [96, 44, 0.8, 0.7],
  [122, 8, 1.1, 2],
  [148, 30, 0.9, 3.1],
  [34, 2, 0.8, 1],
] as const;

/**
 * The sky at a time of day ("HH:MM"): its light, and the sun or the moon where it stands on
 * its way across, from rising on the left to setting on the right. Stars at night.
 * `className` says where in the card the way across is, and how wide.
 */
export function Sky({ time, className }: { time: string; className: string }) {
  const [hours, minutes] = time.split(':').map(Number);
  const hour = hours + minutes / 60;
  const part = partOfDay(hour);
  const night = part === 'night';
  const [high, low] = SKIES[part];

  // How far along its way, 0 to 1; the night runs over midnight.
  const progress = night
    ? ((hour - SUNSET + 24) % 24) / (24 - SUNSET + SUNRISE)
    : (hour - SUNRISE) / (SUNSET - SUNRISE);
  // The point of the dotted curve below (a quadratic Bézier) at that moment.
  const x = 8 + 144 * progress;
  const y = 62 * (1 - progress) ** 2 - 2 * 34 * progress * (1 - progress) + 62 * progress ** 2;

  return (
    <span
      key={part}
      aria-hidden="true"
      className="motion-safe:animate-in motion-safe:fade-in-0 pointer-events-none absolute inset-0 -z-10 duration-700"
    >
      <span
        className="absolute inset-0"
        style={{
          backgroundImage: [
            `radial-gradient(85% 105% at 100% 0%, ${tint(high, 34)}, transparent)`,
            `radial-gradient(70% 80% at 0% 100%, ${tint(low, 18)}, transparent)`,
          ].join(', '),
        }}
      />
      <svg viewBox="0 -8 160 76" className={cn('absolute overflow-visible', className)}>
        <path
          d="M8 62 Q80 -34 152 62"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="0.1 6"
          className="text-foreground/25"
        />
        {night &&
          STARS.map(([cx, cy, r, delay]) => (
            <circle
              key={cx}
              cx={cx}
              cy={cy}
              r={r}
              fill="currentColor"
              className="text-foreground/60 motion-safe:animate-[star-twinkle_4s_ease-in-out_infinite]"
              style={{ animationDelay: `${delay}s` }}
            />
          ))}
        <g transform={`translate(${x} ${y})`}>
          <circle r="17" fill={night ? '#a5b4fc' : high} className="opacity-20" />
          {night ? (
            // A crescent: the moon's edge outside, the shadow's inside.
            <path
              d="M3 -9.5A9.5 9.5 0 1 0 9.5 3A7.5 7.5 0 0 1 3 -9.5Z"
              className="fill-indigo-400 dark:fill-indigo-100"
            />
          ) : (
            <circle r="8.5" fill={part === 'day' ? '#fbbf24' : '#fb923c'} />
          )}
        </g>
      </svg>
    </span>
  );
}
