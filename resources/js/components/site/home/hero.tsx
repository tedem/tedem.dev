import { Birthday, useCelebration } from '@/components/site/home/birthday';
import { HoursGlow, Sky, StatusScene } from '@/components/site/home/day-scenes';
import { StatusDot } from '@/components/site/status-dot';
import { AnalogClock } from '@/components/site/analog-clock';
import { RollingDigits } from '@/components/site/rolling-digits';
import Container from '@/components/site/container';
import { cell, CellLabel, Cells } from '@/components/site/cells';
import { Quotes } from '@/components/site/home/quotes';
import { Screens } from '@/components/site/home/screens';
import { Button } from '@/ui/button';
import { formatUtcOffset, useOwnerTime } from '@/hooks/use-owner-time';
import { useEffect, useState } from 'react';
import { useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import { formatHour, NAME, SLEEP_HOURS, WORKING_HOURS } from '@/content/profile';
import { Link, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowRight, Coffee, Moon } from 'lucide-react';

/* -------------------------------------------------------------------------- */
/* Content                                                                    */
/* -------------------------------------------------------------------------- */

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const SCALE_LABELS = ['00:00', '06:00', '12:00', '18:00'];

/* -------------------------------------------------------------------------- */
/* Intro                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * A status line above the title: at the desk, away from it, asleep or off for the weekend,
 * and what that means for a message. Each state has its own color and its own pace: a light
 * drifts through the glass and the dot pulses, briskly at the desk, like slow breath while
 * asleep (`status-pill` in app.css). Prerendered as at the desk; the client glides to the
 * state of the moment after mount.
 */
export function Availability() {
  const t = useMessages();
  const { phase } = useOwnerTime();
  const state = phase ?? 'atDesk';
  const lines = {
    atDesk: t.contact.availability,
    away: t.contact.availabilityAway,
    asleep: t.contact.availabilityAsleep,
    weekend: t.contact.availabilityWeekend,
  };

  return (
    <p
      data-phase={state}
      className="glass status-pill flex w-fit items-center gap-2.5 rounded-full px-3 py-1.5 text-xs font-medium text-balance max-sm:gap-2 max-sm:px-2.5 max-sm:text-[0.6875rem]"
      suppressHydrationWarning
    >
      <span className="status-pulse relative flex shrink-0">
        <StatusDot phase={state} />
      </span>
      {lines[state]}
    </p>
  );
}

/** Milliseconds until the first screen comes forward, once the drawings are filled in; then for each. */
const FIRST = 3600;
const EACH = 2600;

/**
 * Which of `hero.places` the heading and the stage show: it runs once through the screens
 * (the web, mobile, games, the desktop) and comes to rest on the first, all of them. A
 * visitor's own pick ends the run. Those who prefer less motion get no run.
 */
function useScreen(count: number) {
  const [shown, setShown] = useState(0);
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    if (picked || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let index = 0;
    let timer = 0;
    const next = () => {
      index += 1;
      setShown(index % count);
      if (index < count) timer = window.setTimeout(next, EACH);
    };
    timer = window.setTimeout(next, FIRST);

    return () => window.clearTimeout(timer);
  }, [count, picked]);

  const pick = (index: number) => {
    setPicked(true);
    setShown(index);
  };

  return [shown, pick] as const;
}

/**
 * The heading's second line: a line is drawn under the product as the page opens, and the
 * last words name the screen at the front of the stage (`shown`, see useScreen). They share one grid cell, so the line keeps the width of the
 * longest and nothing around it moves. Screen readers get the sentence as written; those
 * who prefer less motion see it as written, with the line already drawn.
 */
function Eyebrow({ shown }: { shown: number }) {
  const t = useMessages();
  const { eyebrow, mark, places } = t.hero;
  const [before, rest = ''] = eyebrow.split(mark);
  const [between, end = ''] = rest.split(places[0]);
  // The comma right after the product stays on its line.
  const [, stuck = '', gap = ''] = /^(\S*)([\s\S]*)$/.exec(between) ?? [];

  // A translation whose sentence lacks its mark or first place is shown as written.
  if (before === eyebrow || between === rest) return <span className="text-subtle block">{eyebrow}</span>;

  return (
    <span className="text-subtle block">
      <span className="sr-only">{eyebrow}</span>
      <span aria-hidden="true">
        {before}
        <span className="whitespace-nowrap">
          <span className="text-foreground relative inline-block">
            {mark}
            <svg
              viewBox="0 0 200 12"
              preserveAspectRatio="none"
              className="absolute -bottom-[0.1em] left-0 h-[0.14em] w-full overflow-visible"
            >
              <path
                d="M2 9 C 50 3, 120 2, 198 6"
                pathLength={1}
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                strokeDasharray="1"
                className="motion-safe:animate-[draw-underline_900ms_ease-out_600ms_both]"
              />
            </svg>
          </span>
          {stuck}
        </span>
        {gap}
        <span className="inline-grid justify-items-start align-bottom">
          {places.map((place, index) => (
            <span
              key={place}
              className={cn(
                'col-start-1 row-start-1 whitespace-nowrap transition-[opacity,translate,filter] duration-500 ease-out',
                index === shown ? 'translate-y-0 opacity-100' : 'translate-y-[0.25em] opacity-0 blur-[2px]',
              )}
            >
              {place}
              {end}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

function Actions() {
  const t = useMessages();

  const routes = useRoutes();

  // The first step a visitor with a project should take comes first; the products, the
  // proof, second. The products are on this page: a plain anchor needs no Inertia visit.
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:gap-2">
      <Button asChild size="lg" className="max-sm:h-12">
        <Link href={routes.contact().url}>
          {t.hero.talkProject}
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
      <Button asChild size="lg" variant="outline" className="max-sm:h-12">
        <a href="#projects">
          {t.hero.seeProducts}
          <ArrowDown aria-hidden="true" />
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
 * 24 bars, one per hour of the owner's day, in the colors of the states (StatusDot): blue and
 * under a moon while asleep, tall and green at work (grey at the weekend), a cup over the
 * evening. The bar of this hour glows. Purely visual: the same facts are written out in text
 * next to it, so the whole chart is hidden from assistive tech.
 */
function DayStrip({ currentHour, weekend }: { currentHour: number | null; weekend: boolean }) {
  return (
    <div aria-hidden="true">
      <div className="relative flex h-12 items-end gap-0.5 sm:gap-1">
        <Moon
          className="absolute top-1.5 size-3.5 -translate-x-1/2 text-sky-500"
          style={{ left: middleOf(SLEEP_HOURS.start, SLEEP_HOURS.end) }}
        />
        <Coffee
          className="absolute top-1.5 size-3.5 -translate-x-1/2 text-amber-500"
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
        {SCALE_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
}

/**
 * Three cells under the intro, like the numbered strip on laravel.com/cloud: the time in
 * the owner's city, whether they are probably at their desk, and their working day. Their
 * labels are small text, not headings: each cell is a region named by its label, so the
 * page's headings stay its sections.
 */
function Day() {
  const { city, offsetLabel, clock, hour, phase, differenceLabel, isWeekend } = useOwnerTime();
  const { offset } = usePage().props.time;
  const [mine, setMine] = useState(false);
  const [spinning, setSpinning] = useState(false);
  // The visitor's UTC offset in minutes (getTimezoneOffset counts the other way).
  const visitorOffset = clock ? -new Date().getTimezoneOffset() : offset;
  const visitorTime = clock
    ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date())
    : null;
  const toggle = () => {
    setMine((value) => !value);
    setSpinning(true);
    setTimeout(() => setSpinning(false), 950);
  };
  const t = useMessages();

  const ready = clock !== null && hour !== null;
  const time = clock && `${clock.hours}:${clock.minutes}`;
  const shown = mine ? visitorTime : time;

  return (
    // Stacked until lg: three cells with the md gutter leave too little room for the clock.
    <Cells columns={3} from="lg">
      <section
        aria-labelledby="hero-time-title"
        className={cn(cell, 'relative isolate flex flex-col gap-8 overflow-hidden')}
      >
        {shown && <Sky time={shown} />}
        <div className="flex items-center justify-between gap-4">
          <CellLabel id="hero-time-title">{mine ? t.time.yourTime : t.time.timeIn(city)}</CellLabel>
          <span className="text-muted-foreground text-xs font-medium">
            {mine ? formatUtcOffset(visitorOffset) : offsetLabel}
          </span>
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-6">
          {/* A click swaps the clock to the visitor's own time and back; the hands sweep over. */}
          <button
            type="button"
            onClick={toggle}
            aria-pressed={mine}
            aria-label={mine ? t.time.showOwner(city) : t.time.showMine}
            title={mine ? t.time.showOwner(city) : t.time.showMine}
            className="focus-visible:ring-ring focus-visible:ring-offset-background cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-offset-4"
          >
            <AnalogClock
              offset={mine ? visitorOffset : offset}
              inverted={mine}
              spin={spinning}
              className="size-28 shrink-0"
            />
          </button>

          <p className="text-right text-[2rem] leading-none font-medium tracking-[-0.04em] tabular-nums">
            {shown ? (
              <time dateTime={shown}>
                <RollingDigits value={shown} />
              </time>
            ) : (
              // Placeholder until the browser knows the time; keeps the cell from jumping.
              <span aria-hidden="true">--:--</span>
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
          <p className="flex min-h-6 items-center gap-2.5 font-medium">
            {ready && (
              <>
                <StatusDot phase={phase ?? 'away'} />
                {phase === 'atDesk'
                  ? t.time.atDesk
                  : phase === 'asleep'
                    ? t.time.asleep
                    : phase === 'weekend'
                      ? t.time.weekend
                      : t.time.awayFromDesk}
              </>
            )}
          </p>
          <p className="text-muted-foreground mt-1 min-h-6 text-sm">{differenceLabel}</p>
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
            {t.time.workingHours(formatHour(WORKING_HOURS.start), formatHour(WORKING_HOURS.end), city)}{' '}
            {t.contact.replyTime}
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
  const [shown, pick] = useScreen(t.hero.places.length);

  return (
    <section id="hero" aria-labelledby="hero-title" className="relative isolate overflow-x-clip">
      {/* One card like all the others on the page: the intro on the left, the screens on the
          right from lg, stacked below. The status starts it and the buttons end it, level with
          the name and the switch of the stage. */}
      <Container className="pt-4 pb-3 md:pt-6 md:pb-4">
        <div className="card p-gutter relative isolate grid grid-cols-[minmax(0,1fr)] gap-10 overflow-hidden md:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-8 xl:p-9">
          <div className="flex flex-col gap-10">
            {celebrating ? <Birthday /> : <Availability />}

            <div className="my-auto flex flex-col gap-5">
              {/* Capped so the second line breaks into two balanced lines on wide screens instead
                  of running into the stage. */}
              <h1
                id="hero-title"
                className="max-w-3xl text-[min(2.5rem,11.5vw)]/[1.05] font-medium tracking-[-0.05em] text-balance sm:text-[3.5rem]/[1.02] xl:text-[4.25rem]/[1]"
              >
                <span className="block">
                  {t.hero.greeting} {NAME}.
                </span>
                <Eyebrow shown={shown} />
              </h1>

              <p className="text-muted-foreground max-w-[31rem] text-[1.0625rem]/[1.5] font-medium tracking-[-0.01em] text-pretty">
                {t.hero.intro}
              </p>
            </div>

            <Actions />
          </div>

          <Screens shown={shown} onPick={pick} />
        </div>
      </Container>

      <Container className="pb-3 md:pb-4">
        <Quotes />
      </Container>

      <Day />
    </section>
  );
}
