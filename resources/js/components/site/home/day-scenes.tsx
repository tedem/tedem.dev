import type { OwnerPhase } from '@/content/profile';
import { cn } from '@/lib/utils';
import { Coffee, Laptop, Moon, TreePalm } from 'lucide-react';
import type { CSSProperties } from 'react';

/*
 * The pictures behind the home page's three cells about the owner's day (hero.tsx): the sky
 * at the hour the clock shows and what the owner is doing. Decorative, as the cells say the
 * same in words, and still for those who prefer less motion. Each lies behind its cell,
 * which needs `relative isolate overflow-hidden`.
 */

const tint = (color: string, strength: number) => `color-mix(in oklab, ${color} ${strength}%, transparent)`;

const layer = 'pointer-events-none absolute inset-0 -z-10 motion-safe:animate-in motion-safe:fade-in-0 duration-700';

/* -------------------------------------------------------------------------- */
/* Sky                                                                        */
/* -------------------------------------------------------------------------- */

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

/** Stars around the moon's path: x, y and radius in the arc's drawing, and when each twinkles. */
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
 * `className` places the way across somewhere else than the home page's top right corner.
 */
export function Sky({ time, className }: { time: string; className?: string }) {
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
    <span key={part} aria-hidden="true" className={layer}>
      <span
        className="absolute inset-0"
        style={{
          backgroundImage: [
            `radial-gradient(85% 105% at 100% 0%, ${tint(high, 34)}, transparent)`,
            `radial-gradient(70% 80% at 0% 100%, ${tint(low, 18)}, transparent)`,
          ].join(', '),
        }}
      />
      <svg
        viewBox="0 -8 160 76"
        className={cn('absolute top-14 right-6 w-40 overflow-visible md:right-8 xl:right-9', className)}
      >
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

/* -------------------------------------------------------------------------- */
/* What the owner is doing                                                    */
/* -------------------------------------------------------------------------- */

/** Each state's picture and its color, the one of its dot (status-dot.tsx). */
const SCENES = {
  atDesk: { icon: Laptop, color: 'var(--color-emerald-500)' },
  asleep: { icon: Moon, color: 'var(--color-sky-500)' },
  weekend: { icon: TreePalm, color: 'var(--color-violet-500)' },
  away: { icon: Coffee, color: 'var(--color-amber-500)' },
} as const;

/** The z's of sleep, rising one after another. */
function Snore() {
  return (
    <span className="absolute top-2 right-3 flex gap-1.5 font-medium">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="opacity-60 motion-safe:animate-[scene-rise_4.5s_ease-in-out_infinite]"
          style={{ animationDelay: `${index * 0.9}s`, fontSize: `${0.875 + index * 0.25}rem` }}
        >
          z
        </span>
      ))}
    </span>
  );
}

/** A laptop typing at the desk, a moon breathing z's, a palm in the wind, or a coffee steaming. */
export function StatusScene({ phase }: { phase: OwnerPhase }) {
  const { icon: Icon, color } = SCENES[phase];

  return (
    <span key={phase} aria-hidden="true" className={layer} style={{ color }}>
      <span
        className="absolute inset-0"
        style={{
          backgroundImage: [
            `radial-gradient(80% 105% at 100% 0%, ${tint(color, 28)}, transparent)`,
            `radial-gradient(60% 70% at 0% 100%, ${tint(color, 10)}, transparent)`,
          ].join(', '),
        }}
      />
      <span className="absolute top-5 right-6 size-24 lg:size-28">
        <Icon
          strokeWidth={1.25}
          className={cn(
            'size-full origin-bottom opacity-35',
            // The three short strokes over the cup are its steam.
            phase === 'away' &&
              'motion-safe:[&>path:nth-child(1)]:animate-[scene-steam_3s_ease-in-out_infinite] motion-safe:[&>path:nth-child(2)]:animate-[scene-steam_3s_ease-in-out_0.6s_infinite] motion-safe:[&>path:nth-child(4)]:animate-[scene-steam_3s_ease-in-out_1.2s_infinite]',
            phase === 'weekend' && 'motion-safe:animate-[scene-sway_6s_ease-in-out_infinite]',
          )}
        />
        {phase === 'asleep' && <Snore />}
        {phase === 'atDesk' && (
          // Lines of code on the laptop's screen, written over and over.
          <span className="absolute top-[28%] left-1/4 flex w-1/2 flex-col gap-1.5">
            {[70, 100, 45].map((width, index) => (
              <span
                key={width}
                className="h-1 origin-left rounded-full bg-current opacity-50 motion-safe:animate-[scene-type_5s_ease-in-out_infinite]"
                style={{ width: `${width}%`, animationDelay: `${index * 0.6}s` }}
              />
            ))}
          </span>
        )}
      </span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* The working day                                                            */
/* -------------------------------------------------------------------------- */

/** The light behind the hours: the working day's green, or the weekend's violet. */
export function HoursGlow({ weekend }: { weekend: boolean }) {
  const { color } = weekend ? SCENES.weekend : SCENES.atDesk;

  return (
    <span
      aria-hidden="true"
      className={layer}
      style={
        { backgroundImage: `radial-gradient(75% 90% at 100% 0%, ${tint(color, 18)}, transparent)` } as CSSProperties
      }
    />
  );
}
