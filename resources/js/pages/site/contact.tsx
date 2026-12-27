import { SteadyLabel } from '@/components/site/steady-label';
import { AskInvite } from '@/components/site/ask/invite';
import { Form, letterCard, WhatsApp } from '@/components/site/contact-form';
import { GUTTER, PAGE_BOTTOM } from '@/components/site/container';
import { Sky } from '@/components/site/home/day-scenes';
import { RollingDigits } from '@/components/site/rolling-digits';
import { StatusDot } from '@/components/site/status-dot';
import { cell, CellLabel, Cells } from '@/components/site/cells';
import { HomeSection } from '@/components/site/home/section';
import Metadata from '@/components/site/metadata';
import PageIntro from '@/components/site/page-intro';
import { sectionTitle } from '@/components/site/section-header';
import { Button } from '@/ui/button';
import { SocialGlow } from '@/components/site/social-glow';
import { EMAIL, MAILTO, mailtoWithSubject, SOCIALS, WORKING_HOURS } from '@/content/profile';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { useOwnerTime } from '@/hooks/use-owner-time';
import { formatHour, useLocale, useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import { ArrowUpRight, Check, Copy, Mail } from 'lucide-react';

/*
 * /contact is built around one action: writing to the owner. Under the intro, the form takes
 * the wide column, and beside it sits what else a first message needs: the address with
 * buttons to write or copy it, the owner's status right now, and WhatsApp when the server has
 * a number. A question without a project is sent on to /ask, the other accounts follow in one
 * row, and how a project goes closes the page. All copy comes from i18n/messages.
 */

/** A card of the narrow column beside the form, with the room of a small card. */
const sideCard = 'card min-w-0 p-gutter';

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/* -------------------------------------------------------------------------- */
/* Intro                                                                      */
/* -------------------------------------------------------------------------- */

function Intro() {
  const t = useMessages();

  return (
    <PageIntro title={t.contact.title} lead={t.contact.description}>
      <p className="chip glass min-h-8">
        <StatusDot />
        {t.contact.availability}
        <span className="text-muted-foreground font-normal">· {t.contact.replyChip}</span>
      </p>
    </PageIntro>
  );
}

/* -------------------------------------------------------------------------- */
/* Message: the form                                                          */
/* -------------------------------------------------------------------------- */

function Message() {
  const t = useMessages();
  const copy = t.contact.form;

  return (
    <section id="message" aria-labelledby="message-title" className={cn(cell, letterCard, 'scroll-mt-24')}>
      <h2 id="message-title" className="sr-only">
        {copy.title}
      </h2>
      <Form>
        <CellLabel>{copy.eyebrow}</CellLabel>
        <p className={cn('mt-4', sectionTitle)}>{copy.title}</p>
        <p className="text-muted-foreground text-lead mt-4">{copy.description}</p>
      </Form>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Aside: email, status, accounts                                             */
/* -------------------------------------------------------------------------- */

function Email() {
  const t = useMessages();
  const page = t.contact.page;
  const { status, copy } = useCopyToClipboard();
  const copied = status === 'copied';

  return (
    <section id="email" aria-labelledby="email-title" className={cn(sideCard, 'scroll-mt-24')}>
      <CellLabel id="email-title">{page.emailEyebrow}</CellLabel>
      <a
        href={MAILTO}
        className={cn(
          'hover:text-muted-foreground active:text-muted-foreground mt-8 inline-block text-2xl/[1.1] font-medium tracking-[-0.04em] break-all transition-colors',
          focusRing,
        )}
      >
        {EMAIL}
      </a>
      <p className="text-muted-foreground mt-3 text-sm/6">{page.emailDescription}</p>

      {/* Side by side where both labels fit on one line, stacked on the narrowest phones. */}
      <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.55rem),1fr))] gap-2">
        <Button className="h-11 max-sm:px-1.5" asChild>
          <a href={mailtoWithSubject(t.contact.emailSubject)}>
            <Mail aria-hidden="true" />
            {t.contact.startEmail}
          </a>
        </Button>
        <Button
          variant="outline"
          type="button"
          className="h-11 max-sm:px-1.5"
          onClick={() => copy(EMAIL, t.contact.copyError)}
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          <SteadyLabel
            labels={[t.contact.copyAddress, t.contact.copied]}
            shown={copied ? t.contact.copied : t.contact.copyAddress}
          />
        </Button>

        {/* Announces success, as the button label alone isn't announced. A failure has a note of its own. */}
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {copied ? t.contact.copiedMessage : ''}
        </span>
      </div>
    </section>
  );
}

/** The owner's day from midnight to midnight: the working hours filled in, and a mark at the time now. */
function DayBar({ hour, minutes, resting }: { hour: number | null; minutes: number; resting: boolean }) {
  const { start, end } = WORKING_HOURS;
  const at = (hours: number) => `${(hours / 24) * 100}%`;

  return (
    <span aria-hidden="true" className="relative mt-3 block h-2">
      <span className="bg-foreground/10 absolute inset-0 rounded-full" />
      <span
        className={cn(
          'absolute inset-y-0 rounded-full transition-colors',
          resting ? 'bg-foreground/20' : 'bg-emerald-600 dark:bg-emerald-500',
        )}
        style={{ left: at(start), width: at(end - start) }}
      />
      {hour !== null && (
        <span
          className="bg-foreground ring-card absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full ring-3"
          style={{ left: at(hour + minutes / 60) }}
        />
      )}
    </span>
  );
}

/**
 * The owner right now. The sky over their city takes the room that the form beside it
 * leaves, with the time in it; under it, what they're doing, their day, and the reply time.
 */
function Status() {
  const t = useMessages();
  const page = t.contact.page;
  // Timezone, locale, and offset come from Laravel; see use-owner-time.ts. All null until mounted.
  const { city, offsetLabel, clock, timeLabel, hour, phase, isWeekend, sleepsIn, differenceLabel } = useOwnerTime();
  const locale = useLocale();
  const time = clock && `${clock.hours}:${clock.minutes}`;
  const statuses = {
    atDesk: t.time.atDesk,
    asleep: sleepsIn ? t.time.asleepWeekend : t.time.asleep,
    weekend: t.time.weekend,
    away: t.time.awayFromDesk,
  };

  return (
    <section aria-labelledby="status-title" className={cn(sideCard, 'relative isolate flex flex-col overflow-hidden')}>
      <CellLabel id="status-title">{page.statusLabel}</CellLabel>

      {/* The room for the sky: at least the arc's own height, and all that is left over. */}
      <div className="flex min-h-80 flex-1 flex-col">
        {time && (
          <Sky time={time} className="top-48 right-1/2 w-[min(78%,20rem)] translate-x-1/2 md:right-1/2 xl:right-1/2" />
        )}
        <p className="mt-8 text-[3.5rem]/none font-medium tracking-[-0.05em] max-[22.5rem]:text-5xl/none">
          <span className="sr-only">{t.time.localTimeIn(city)}: </span>
          {time && timeLabel ? (
            <time dateTime={time}>
              <RollingDigits value={timeLabel} />
            </time>
          ) : (
            '--:--'
          )}
        </p>
        <p className="text-foreground/75 mt-3 min-h-5 text-sm">
          {city} · {offsetLabel}
          {differenceLabel && ` · ${differenceLabel}`}
        </p>
      </div>

      {/* Two lines are kept for the status, so nothing shifts when the clock mounts. */}
      <p className="flex min-h-14 items-end text-lg/7 font-medium tracking-[-0.02em] text-balance">
        {phase && (
          <span>
            <StatusDot phase={phase} className="mr-3 size-2 align-middle" />
            {statuses[phase]}
          </span>
        )}
      </p>

      <div className="border-border mt-6 border-t pt-6">
        <p className="flex items-baseline justify-between gap-4 text-sm">
          <span className="text-muted-foreground">{t.contact.workingHoursLabel}</span>
          <span className="font-medium tabular-nums">
            {t.time.range(formatHour(WORKING_HOURS.start, locale), formatHour(WORKING_HOURS.end, locale))}
          </span>
        </p>
        <DayBar hour={hour} minutes={Number(clock?.minutes ?? 0)} resting={isWeekend ?? false} />
        <p className="mt-6 flex items-baseline justify-between gap-4 text-sm">
          <span className="text-muted-foreground">{t.contact.replyTimeLabel}</span>
          <span className="font-medium tabular-nums">{t.contact.replyWithin}</span>
        </p>
      </div>
    </section>
  );
}

/** The other accounts, one row of cards under the form. */
function Elsewhere() {
  const t = useMessages();
  const page = t.contact.page;

  return (
    <section id="elsewhere" aria-labelledby="elsewhere-title" className="scroll-mt-24">
      <h2 id="elsewhere-title" className="sr-only">
        {page.elsewhereTitle}
      </h2>
      <ul
        role="list"
        className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,max(8rem,34%)),1fr))] gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-4"
      >
        {SOCIALS.map((social) => {
          const { href, label: name, handle, icon: Icon } = social;

          return (
            <li key={name} className="flex">
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  'card group hover:bg-card active:bg-muted relative isolate flex min-w-0 flex-1 items-center gap-2 overflow-hidden p-4 transition-[background-color,translate] motion-safe:hover:-translate-y-0.5 max-[24rem]:p-3',
                  focusRing,
                )}
              >
                <SocialGlow social={social} />
                <span
                  aria-hidden="true"
                  className="glass flex size-10 shrink-0 items-center justify-center rounded-full"
                >
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{name}</span>
                  <span className="text-foreground/75 mt-0.5 block text-sm wrap-anywhere">{handle}</span>
                  <span className="sr-only">{t.common.opensInNewTab}</span>
                </span>
                <ArrowUpRight
                  className="text-subtle group-hover:text-foreground size-4 shrink-0 transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5 max-sm:hidden"
                  aria-hidden="true"
                />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The form beside the address and status, then the way to /ask and the accounts under both. */
function Contact({ whatsapp }: { whatsapp: boolean }) {
  return (
    <div className={cn('flex flex-col gap-3 md:gap-4', GUTTER)}>
      <div className="grid grid-cols-1 gap-3 md:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <Message />
        <aside className="flex flex-col gap-3 md:gap-4 [&>:last-child]:flex-1">
          <Email />
          <Status />
          {whatsapp && <WhatsApp className="md:p-gutter" />}
        </aside>
      </div>
      <AskInvite />
      <Elsewhere />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Process                                                                    */
/* -------------------------------------------------------------------------- */

function Process() {
  const page = useMessages().contact.page;

  return (
    <HomeSection
      id="process"
      eyebrow={page.processEyebrow}
      title={page.processTitle}
      description={page.processDescription}
    >
      <Cells columns={page.steps.length} from="lg" as="ol">
        {page.steps.map(({ title, text }, index) => (
          <li key={title} className={cn(cell, 'flex flex-col gap-8')}>
            <span
              className="glass flex size-10 items-center justify-center rounded-full text-sm font-medium tabular-nums"
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <span>
              <span className="block text-lg font-medium tracking-[-0.02em]">{title}</span>
              <span className="text-muted-foreground mt-2 block text-sm/6 text-pretty">{text}</span>
            </span>
          </li>
        ))}
      </Cells>
    </HomeSection>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function ContactPage({ whatsapp }: { whatsapp: boolean }) {
  const t = useMessages();

  return (
    <>
      <Metadata title={t.nav.contact} description={t.contact.description} pageType="ContactPage" />

      <Intro />
      <Contact whatsapp={whatsapp} />
      {/* The same room above the footer as every other page. */}
      <div className={PAGE_BOTTOM}>
        <Process />
      </div>
    </>
  );
}
