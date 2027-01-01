import type { OwnerPhase } from '@/content/profile';
import { cn } from '@/lib/utils';
import { Coffee, Laptop, Moon, TreePalm } from 'lucide-react';
import type { CSSProperties } from 'react';

/*
 * The pictures behind the home page's cells about the owner (day.tsx): what they're doing, and
 * the light over their hours. Decorative, as the cells say the same in words, and still for
 * those who prefer less motion. Each lies behind its cell, which needs `relative isolate
 * overflow-hidden`. The sky behind the clock is in sky.tsx.
 */

const tint = (color: string, strength: number) => `color-mix(in oklab, ${color} ${strength}%, transparent)`;

const layer = 'pointer-events-none absolute inset-0 -z-10 motion-safe:animate-in motion-safe:fade-in-0 duration-700';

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
