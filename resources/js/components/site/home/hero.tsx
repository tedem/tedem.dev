import { Birthday, useCelebration } from '@/components/site/home/birthday';
import { Day } from '@/components/site/home/day';
import { StatusDot } from '@/components/site/status-dot';
import Container, { PAGE_TOP } from '@/components/site/container';
import { EveryScreen } from '@/components/site/home/every-screen';
import { Quotes } from '@/components/site/home/quotes';
import { Button } from '@/ui/button';
import { useOwnerTime } from '@/hooks/use-owner-time';
import { useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import { NAME } from '@/content/profile';
import { Link } from '@inertiajs/react';
import { ArrowDown, ArrowRight } from 'lucide-react';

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

      {/* Half of what is between sections: The cells below are still the opening, but another group. */}
      <Container className="pb-12 lg:pb-16">
        <EveryScreen />
      </Container>

      <Container className="pb-3 md:pb-4">
        <Quotes />
      </Container>

      <Day />
    </section>
  );
}
