import { Birthday, useCelebration } from '@/components/site/home/birthday';
import { HoursGlow, Sky, StatusScene } from '@/components/site/home/day-scenes';
import { StatusDot } from '@/components/site/status-dot';
import { AnalogClock } from '@/components/site/analog-clock';
import { RollingDigits } from '@/components/site/rolling-digits';
import Container, { PAGE_TOP } from '@/components/site/container';
import { cell, CellLabel, Cells } from '@/components/site/cells';
import { EveryScreen } from '@/components/site/home/every-screen';
import { Quotes } from '@/components/site/home/quotes';
import { Button } from '@/ui/button';
import { formatUtcOffset, useOwnerTime } from '@/hooks/use-owner-time';
import { useEffect, useRef, useState } from 'react';
import { formatHour, formatTime, type Locale, useLocale, useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import { NAME, SLEEP_HOURS, WORKING_HOURS } from '@/content/profile';
import { Link, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowRight, Coffee, Moon } from 'lucide-react';

/* -------------------------------------------------------------------------- */
/* Content                                                                    */
/* -------------------------------------------------------------------------- */

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const SCALE_LABELS: Record<Locale, readonly string[]> = {
  tr: ['00.00', '06.00', '12.00', '18.00'],
  en: ['Midnight', '6:00 AM', 'Noon', '6:00 PM'],
};

/* -------------------------------------------------------------------------- */
/* Intro                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * A status line above the title: at the desk, away from it, asleep, or off for the weekend,
 * and what that means for a message. Each state has its own color and its own pace: A light
 * drifts through the glass, and the dot pulses, briskly at the desk, like slow breath while
 * asleep (`status-pill` in app.css). Prerendered as at the desk; the client glides to the
 * state of the moment after mount.
 */
export function Availability() {
  const t = useMessages();
  const { phase, sleepsIn } = useOwnerTime();
  const state = phase ?? 'atDesk';
  const lines = {
    atDesk: t.contact.availability,
    away: t.contact.availabilityAway,
    asleep: sleepsIn ? t.contact.availabilityAsleepWeekend : t.contact.availabilityAsleep,
    weekend: t.contact.availabilityWeekend,
  };

  return (
    <p
      data-phase={state}
      className="glass status-pill chip min-h-8 text-balance max-[22.5rem]:px-2"
      suppressHydrationWarning
    >
      <span className="status-pulse relative flex shrink-0">
        <StatusDot phase={state} />
      </span>
      {lines[state]}
    </p>
  );
}

/**
 * The heading's second line, with its last words lit: They name what the cards below show. Its
 * period is the dot that is on each of them (home/every-screen.tsx). The quiet half takes
 * a little of the light of the cards (`opening-matte` in app.css).
 */
function Eyebrow() {
  const { eyebrow, mark } = useMessages().hero;

  // A translation whose sentence doesn't end in its mark is shown as written.
  if (!eyebrow.endsWith(mark)) return <span className="text-subtle block">{eyebrow}</span>;

  return (
    <span className="block">
      <span className="opening-matte">{eyebrow.slice(0, -mark.length).trimEnd()}</span>{' '}
      <span className="text-foreground whitespace-nowrap">
        {mark.slice(0, -1)}
        <span className="text-indigo-500 dark:text-indigo-400">{mark.slice(-1)}</span>
      </span>
    </span>
  );
}

/**
 * The light the cards below throw up behind the words, each in its own color, and the lines of
 * their edges, drawn on upward: The canvas and the cards are one drawing. A card under the
 * pointer turns its light up (`opening` in app.css).
 */
function Light() {
  return (
    <>
      <div aria-hidden="true" className="opening-light">
        {(['web', 'game', 'desktop', 'mobile', 'cad'] as const).map((key) => (
          <span key={key} data-of={key} />
        ))}
      </div>
      <div aria-hidden="true" className="opening-lines">
        {(['web', 'desktop', 'mobile', 'cad'] as const).map((key) => (
          <span key={key} data-of={key} />
        ))}
      </div>
    </>
  );
}

function Actions() {
  const t = useMessages();

  const routes = useRoutes();

  // The first step a visitor with a project should take comes first; the products, the
  // proof, second. The products are on this page: A plain anchor needs no Inertia visit.
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-2">
      <Button asChild size="lg" className="max-sm:h-12">
        <Link href={routes.contact().url}>
          {t.hero.talkProject}
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Link>
      </Button>
      <Button asChild size="lg" variant="outline" className="opening-glass max-sm:h-12">
        <a href="#projects">
          {t.hero.seeProducts}
          <ArrowDown data-icon="inline-end" aria-hidden="true" />
        </a>
      </Button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* A day in the owner's timezone                                              */
/* -------------------------------------------------------------------------- */

/** The middle of a stretch of hours on the strip, as a distance from its left edge. */
const middleOf = (start: number, end: number) => `${((start + end) / 48) * 100}%`;

/**
 * Twenty-four bars, one per hour of the owner's day, in the colors of the states (StatusDot): blue and
 * under a moon while asleep, tall and green at work (gray on the weekend), a cup over the
 * evening. The bar of this hour glows. Purely visual: The same facts are written out in text
 * next to it, so the whole chart is hidden from assistive tech.
 */
function DayStrip({ currentHour, weekend }: { currentHour: number | null; weekend: boolean }) {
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

/**
 * Three cells under the intro, like the numbered strip on laravel.com/cloud: the time in
 * the owner's city, whether they are probably at their desk, and their working day. Their
 * labels are small text, not headings: Each cell is a region named by its label, so the
 * page's headings stay its sections.
 */
function Day() {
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
        aria-labelledby="hero-time-title"
        className={cn(cell, 'relative isolate flex flex-col gap-8 overflow-hidden')}
      >
        {shown && <Sky time={shown} />}
        <div className="flex items-center justify-between gap-4">
          <CellLabel id="hero-time-title">{mine ? t.time.yourTime : t.time.timeIn(city)}</CellLabel>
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
        aria-labelledby="hero-status-title"
        // Tall enough when stacked for the picture to stay clear of the words under it.
        className={cn(cell, 'relative isolate flex flex-col gap-8 overflow-hidden max-lg:min-h-60')}
      >
        {phase && <StatusScene phase={phase} />}
        <CellLabel id="hero-status-title">{t.hero.status}</CellLabel>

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
        aria-labelledby="hero-hours-title"
        className={cn(cell, 'relative isolate flex flex-col gap-8 overflow-hidden')}
      >
        <HoursGlow weekend={isWeekend ?? false} />
        <CellLabel id="hero-hours-title">{t.hero.hours}</CellLabel>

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

/* -------------------------------------------------------------------------- */
/* Section                                                                    */
/* -------------------------------------------------------------------------- */

export default function Hero() {
  const t = useMessages();
  const celebrating = useCelebration();

  return (
    <section id="hero" aria-labelledby="hero-title" className="relative isolate overflow-x-clip">
      {/* Open on the canvas, as every other page starts (page-intro.tsx), on the columns of the
          cards that follow: From lg the status stands over the first, the words over the second. */}
      <Container
        className={cn('opening flex flex-col gap-6 pb-10 lg:grid lg:grid-cols-7 lg:gap-x-4 lg:pb-12', PAGE_TOP)}
      >
        <Light />

        <div className="lg:col-span-2 lg:row-start-2">{celebrating ? <Birthday /> : <Availability />}</div>

        <h1
          id="hero-title"
          className="text-[min(2.5rem,11.5vw)]/[1.05] font-medium tracking-[-0.05em] text-balance sm:text-[3.5rem]/[1.02] lg:col-span-full lg:row-start-1 lg:text-[4.5rem]/[1]"
        >
          <span className="block">
            {t.hero.greeting} {NAME}.
          </span>
          <Eyebrow />
        </h1>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <p className="text-muted-foreground text-lead max-w-[37.25rem] font-medium tracking-[-0.01em] text-pretty lg:max-w-[47rem]">
            {t.hero.intro} <span className="text-foreground">{t.hero.introEnd}</span>
          </p>
          <Actions />
        </div>
      </Container>

      <Container className="pb-3 md:pb-4">
        <EveryScreen />
      </Container>

      <Container className="pb-3 md:pb-4">
        <Quotes />
      </Container>

      <Day />
    </section>
  );
}
