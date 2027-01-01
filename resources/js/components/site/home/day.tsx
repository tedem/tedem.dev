import { AnalogClock } from '@/components/site/analog-clock';
import { cell, CellLabel, Cells } from '@/components/site/cells';
import { DayStrip } from '@/components/site/day-strip';
import { HoursGlow, StatusScene } from '@/components/site/home/day-scenes';
import { RollingDigits } from '@/components/site/rolling-digits';
import { Sky } from '@/components/site/sky';
import { StatusDot } from '@/components/site/status-dot';
import { WORKING_HOURS } from '@/content/profile';
import { formatUtcOffset, useOwnerTime } from '@/hooks/use-owner-time';
import { formatHour, formatTime, useLocale, useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import { usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

/**
 * Three cells under the intro, like the numbered strip on laravel.com/cloud: the time in
 * the owner's city, whether they are probably at their desk, and their working day. Their
 * labels are small text, not headings: Each cell is a region named by its label, so the
 * page's headings stay its sections.
 */
export function Day() {
  const { city, offsetLabel, clock, hour, phase, differenceLabel, isWeekend, sleepsIn } = useOwnerTime();
  const { offset } = usePage().props.time;
  const locale = useLocale();
  const [mine, setMine] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const spin = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(spin.current), []);
  // The visitor's UTC offset in minutes (getTimezoneOffset counts the other way).
  const visitorOffset = clock ? -new Date().getTimezoneOffset() : offset;
  const visitorTime = clock
    ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date())
    : null;
  const toggle = () => {
    setMine((value) => !value);
    setSpinning(true);
    clearTimeout(spin.current);
    spin.current = setTimeout(() => setSpinning(false), 950);
  };
  const t = useMessages();

  const ready = clock !== null && hour !== null;
  const time = clock && `${clock.hours}:${clock.minutes}`;
  const shown = mine ? visitorTime : time;

  return (
    // Stacked until lg: Three cells with the md gutter leave too little room for the clock.
    <Cells columns={3} from="lg">
      <section
        aria-labelledby="day-time-title"
        className={cn(cell, 'relative isolate flex flex-col gap-8 overflow-hidden')}
      >
        {shown && <Sky time={shown} className="top-14 right-6 w-40 md:right-8" />}
        <div className="flex items-center justify-between gap-4">
          <CellLabel id="day-time-title">{mine ? t.time.yourTime : t.time.timeIn(city)}</CellLabel>
          {/* The sky is behind it, in any of its colors. */}
          <span className="text-foreground/75 text-xs font-medium">
            {mine ? formatUtcOffset(visitorOffset) : offsetLabel}
          </span>
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-6 max-sm:gap-x-2 lg:max-xl:gap-3">
          {/* A click swaps the clock to the visitor's own time and back; the hands sweep over. */}
          <button
            type="button"
            onClick={toggle}
            aria-label={mine ? t.time.showOwner(city) : t.time.showMine}
            title={mine ? t.time.showOwner(city) : t.time.showMine}
            className="focus-visible:ring-ring focus-visible:ring-offset-background cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-offset-4"
          >
            <AnalogClock
              offset={mine ? visitorOffset : offset}
              inverted={mine}
              spin={spinning}
              className="size-28 shrink-0 lg:max-xl:size-20"
            />
          </button>

          <p className="text-right text-[2rem] leading-none font-medium tracking-[-0.04em] tabular-nums lg:max-xl:text-2xl/none">
            {shown ? (
              <time dateTime={shown}>
                <RollingDigits value={formatTime(shown, locale)} />
              </time>
            ) : (
              // Placeholder until the browser knows the time, as wide as that; keeps the cell from jumping.
              <span aria-hidden="true" className="inline-grid">
                <span className="col-start-1 row-start-1">{locale === 'tr' ? '--.--' : '--:-- PM'}</span>
                <span className="invisible col-start-1 row-start-1">{locale === 'tr' ? '00.00' : '00:00 PM'}</span>
              </span>
            )}
          </p>
        </div>
      </section>

      <section
        aria-labelledby="day-status-title"
        // Tall enough when stacked for the picture to stay clear of the words under it.
        className={cn(cell, 'relative isolate flex flex-col gap-8 overflow-hidden max-lg:min-h-60')}
      >
        {phase && <StatusScene phase={phase} />}
        <CellLabel id="day-status-title">{t.time.status}</CellLabel>

        {/* min-h reserves each line so nothing shifts when the clock mounts. */}
        <div className="mt-auto">
          <p className="flex min-h-6 items-center gap-3 font-medium">
            {ready && (
              <>
                <StatusDot phase={phase ?? 'away'} />
                {phase === 'atDesk'
                  ? t.time.atDesk
                  : phase === 'asleep'
                    ? sleepsIn
                      ? t.time.asleepWeekend
                      : t.time.asleep
                    : phase === 'weekend'
                      ? t.time.weekend
                      : t.time.awayFromDesk}
              </>
            )}
          </p>
          <p className="text-muted-foreground mt-2 min-h-6 text-sm">{differenceLabel}</p>
        </div>
      </section>

      <section
        aria-labelledby="day-hours-title"
        className={cn(cell, 'relative isolate flex flex-col gap-8 overflow-hidden')}
      >
        <HoursGlow weekend={isWeekend ?? false} />
        <CellLabel id="day-hours-title">{t.time.hours}</CellLabel>

        <div className="mt-auto">
          <DayStrip currentHour={hour} weekend={isWeekend ?? false} />
          <p className="text-muted-foreground mt-4 text-sm text-pretty">
            {t.time.workingHours(formatHour(WORKING_HOURS.start, locale), formatHour(WORKING_HOURS.end, locale), city)}
          </p>
        </div>
      </section>
    </Cells>
  );
}
