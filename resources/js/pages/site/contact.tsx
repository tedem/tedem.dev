import ContactForm from '@/components/site/contact-form';
import { StatusDot } from '@/components/site/status-dot';
import { cell, CellLabel, Cells } from '@/components/site/cells';
import { HomeSection } from '@/components/site/home/section';
import Metadata from '@/components/site/metadata';
import PageIntro from '@/components/site/page-intro';
import { Button } from '@/components/ui/button';
import { EMAIL, formatHour, MAILTO, mailtoWithSubject, SOCIALS, WORKING_HOURS } from '@/content/profile';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { useOwnerTime } from '@/hooks/use-owner-time';
import { useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import { ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import type { ReactNode } from 'react';

/*
 * /contact is built around one action: writing to the owner. The intro carries the email
 * buttons; under it, sections laid out like the home page's: the form (and WhatsApp, when
 * the server has a number), the address with what helps in a first message and the owner's
 * status right now, how a project goes from there, and the other channels. All copy comes
 * from i18n/messages.
 */

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/* -------------------------------------------------------------------------- */
/* Intro                                                                      */
/* -------------------------------------------------------------------------- */

function Intro() {
  const t = useMessages();
  const { status, copy } = useCopyToClipboard();
  const copied = status === 'copied';
  const copyMessages = {
    idle: '',
    copied: t.contact.copiedMessage,
    error: t.contact.copyError,
  };

  return (
    <PageIntro title={t.contact.title} lead={t.contact.description}>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:gap-2">
        <Button size="lg" className="max-sm:h-12" asChild>
          <a href={mailtoWithSubject(t.contact.emailSubject)}>
            <Mail aria-hidden="true" />
            {t.contact.startEmail}
          </a>
        </Button>
        <Button size="lg" variant="outline" type="button" className="max-sm:h-12" onClick={() => copy(EMAIL)}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied ? t.contact.copied : t.contact.copyAddress}
        </Button>

        {/* Announces success or failure; the button label alone is not announced. */}
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {copyMessages[status]}
        </span>
      </div>
    </PageIntro>
  );
}

/* -------------------------------------------------------------------------- */
/* Email                                                                      */
/* -------------------------------------------------------------------------- */

/** One label/value row of the status cell. */
function StatusRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="text-muted-foreground text-sm">{label}</dt>
      {/* Time-based values can differ from the prerendered HTML; the client value wins after mount. */}
      <dd className="text-right text-sm font-medium tabular-nums" suppressHydrationWarning>
        {children}
      </dd>
    </div>
  );
}

function Email() {
  const t = useMessages();
  const page = t.contact.page;
  // Timezone, locale and offset come from Laravel; see use-owner-time.ts.
  const { city, offsetLabel, clock, hour, phase, differenceLabel } = useOwnerTime();
  const ready = clock !== null && hour !== null;
  const time = clock && `${clock.hours}:${clock.minutes}`;

  return (
    <HomeSection id="email" eyebrow={page.emailEyebrow} title={page.emailTitle} description={page.emailDescription}>
      <Cells columns={3} from="lg">
        <div className={cn(cell, 'flex flex-col justify-between gap-12 lg:col-span-2')}>
          <div>
            <CellLabel index={1}>{page.addressLabel}</CellLabel>
            <a
              href={MAILTO}
              className={cn(
                'hover:text-muted-foreground mt-8 inline-block text-[2rem]/[1.1] font-medium tracking-[-0.04em] break-all transition-colors sm:text-[2.5rem]/[1.05]',
                focusRing,
              )}
            >
              {EMAIL}
            </a>
          </div>

          <div>
            <p className="text-muted-foreground text-xs font-medium">{page.includeLabel}</p>
            <ul className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-3">
              {page.include.map((item) => (
                <li key={item} className="flex gap-2.5 text-sm/6">
                  <Check className="text-subtle mt-1 size-4 shrink-0" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={cell}>
          <CellLabel index={2}>{page.statusLabel}</CellLabel>
          <dl className="divide-border border-border mt-8 divide-y border-y">
            <StatusRow label={t.contact.replyTimeLabel}>{t.contact.replyWithin}</StatusRow>
            <StatusRow label={t.time.localTimeIn(city)}>
              {time ? <time dateTime={time}>{time}</time> : '--:--'}{' '}
              <span className="text-subtle font-normal">{offsetLabel}</span>
            </StatusRow>
            <StatusRow label={t.contact.workingHoursLabel}>
              {formatHour(WORKING_HOURS.start)}–{formatHour(WORKING_HOURS.end)}
            </StatusRow>
          </dl>
          {/* min-h reserves the lines so nothing shifts when the clock mounts. */}
          <p className="text-muted-foreground mt-4 flex min-h-6 items-center gap-2 text-sm" suppressHydrationWarning>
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
          <p className="text-muted-foreground min-h-6 text-sm" suppressHydrationWarning>
            {differenceLabel}
          </p>
        </div>
      </Cells>
    </HomeSection>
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
          <li key={title} className={cn(cell, 'flex flex-col gap-12')}>
            <span className="text-foreground text-xs font-medium tabular-nums" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span>
              <span className="block font-medium tracking-[-0.015em]">{title}</span>
              <span className="text-muted-foreground mt-2 block text-sm/6 text-pretty">{text}</span>
            </span>
          </li>
        ))}
      </Cells>
    </HomeSection>
  );
}

/* -------------------------------------------------------------------------- */
/* Elsewhere                                                                  */
/* -------------------------------------------------------------------------- */

function Elsewhere() {
  const t = useMessages();
  const page = t.contact.page;

  return (
    <HomeSection
      id="elsewhere"
      eyebrow={page.elsewhereEyebrow}
      title={page.elsewhereTitle}
      description={t.aboutPage.elsewhereText}
    >
      <Cells columns={SOCIALS.length} from="lg" as="ul" className="sm:grid-cols-2">
        {SOCIALS.map(({ href, label: name, handle, icon: Icon }) => (
          <li key={name} className="bg-background flex">
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(cell, 'group hover:bg-muted/50 flex flex-1 flex-col gap-12 transition-colors', focusRing)}
            >
              <span className="flex items-start justify-between">
                <Icon className="size-6" aria-hidden="true" />
                <ArrowUpRight
                  className="text-subtle group-hover:text-foreground size-4 transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </span>
              <span>
                <span className="block text-sm font-medium">{name}</span>
                <span className="text-muted-foreground block truncate text-sm">{handle}</span>
                <span className="sr-only">{t.common.opensInNewTab}</span>
              </span>
            </a>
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
      <ContactForm whatsapp={whatsapp} />
      <Email />
      <Process />
      <Elsewhere />
    </>
  );
}
