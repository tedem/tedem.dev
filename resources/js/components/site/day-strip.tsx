import { type Locale, useLocale } from '@/i18n';
import { SLEEP_HOURS, WORKING_HOURS } from '@/content/profile';
import { cn } from '@/lib/utils';
import { Coffee, Moon } from 'lucide-react';

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const SCALE_LABELS: Record<Locale, readonly string[]> = {
  tr: ['00.00', '06.00', '12.00', '18.00'],
  en: ['Midnight', '6:00 AM', 'Noon', '6:00 PM'],
};

/** The middle of a stretch of hours on the strip, as a distance from its left edge. */
const middleOf = (start: number, end: number) => `${((start + end) / 48) * 100}%`;

/**
 * Twenty-four bars, one per hour of the owner's day, in the colors of the states (StatusDot): blue and
 * under a moon while asleep, tall and green at work (gray on the weekend), a cup over the
 * evening. The bar of this hour glows. Purely visual: The same facts are written out in text
 * next to it, so the whole chart is hidden from assistive tech.
 */
export function DayStrip({ currentHour, weekend }: { currentHour: number | null; weekend: boolean }) {
  return (
    <div aria-hidden="true">
      <div className="relative flex h-12 items-end gap-0.5 sm:gap-1">
        <Moon
          className="absolute top-1.5 size-3 -translate-x-1/2 text-sky-500"
          style={{ left: middleOf(SLEEP_HOURS.start, SLEEP_HOURS.end) }}
        />
        <Coffee
          className="absolute top-1.5 size-3 -translate-x-1/2 text-amber-500"
          style={{ left: middleOf(WORKING_HOURS.end, 24) }}
        />
        {HOURS.map((hour) => {
          const inShift = hour >= WORKING_HOURS.start && hour < WORKING_HOURS.end;
          const asleep = hour >= SLEEP_HOURS.start && hour < SLEEP_HOURS.end;
          const isCurrent = hour === currentHour;

          return (
            <span
              key={hour}
              style={{ animationDelay: `${hour * 25}ms` }}
              className={cn(
                'flex-1 origin-bottom rounded-full motion-safe:animate-[bar-grow_700ms_cubic-bezier(0.2,0.8,0.2,1)_both]',
                inShift ? 'h-full' : 'h-5',
                isCurrent
                  ? 'bg-brand shadow-[0_0_14px_color-mix(in_oklab,var(--brand)_55%,transparent)]'
                  : inShift
                    ? weekend
                      ? 'bg-input'
                      : 'bg-linear-to-t from-emerald-500/35 to-emerald-500/80'
                    : asleep
                      ? 'bg-sky-500/30'
                      : 'bg-foreground/10',
              )}
            />
          );
        })}
      </div>

      <div className="text-muted-foreground mt-3 grid grid-cols-4 text-xs font-medium">
        {SCALE_LABELS[useLocale()].map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
}
