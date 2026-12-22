import { cell, CellLabel, Cells } from '@/components/site/cells';
import { GUTTER, SIDEBAR_GRID } from '@/components/site/container';
import PageIntro from '@/components/site/page-intro';
import SectionHeader from '@/components/site/section-header';
import SideNav from '@/components/site/side-nav';
import { Button } from '@/ui/button';
import { SocialGlow } from '@/components/site/social-glow';
import { CAREER_START, CURRENT_FOCUS, EMAIL, MAILTO, SOCIALS, STACK_GROUPS, yearsSince } from '@/content/profile';
import { useOwnerTime } from '@/hooks/use-owner-time';
import { type Messages, useMessages } from '@/i18n';
import { ICONS, isApart, TINTS } from '@/components/site/home/about';
import Metadata from '@/components/site/metadata';
import { cn } from '@/lib/utils';
import { ArrowUpRight, Mail } from 'lucide-react';
import type { ReactNode } from 'react';

/*
 * /about reads like a document rather than a landing page: the side menu column of the
 * home page with the key facts and the chapters in it, and numbered chapters of cells
 * on the right. The copy lives in
 * i18n/messages and the data in content/profile.ts, both shared with the home page.
 */

type Chapter = {
  /** Anchor id, the same in every language so shared links keep working. */
  id: string;
  key: keyof Messages['aboutPage']['chapters'];
};

const CHAPTERS: readonly Chapter[] = [
  { id: 'what-i-do', key: 'whatIDo' },
  { id: 'how-i-work', key: 'howIWork' },
  { id: 'stack', key: 'stack' },
  { id: 'elsewhere', key: 'elsewhere' },
];

const pad = (value: number) => String(value).padStart(2, '0');

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/* -------------------------------------------------------------------------- */
/* Intro                                                                      */
/* -------------------------------------------------------------------------- */

function Intro() {
  const t = useMessages();

  return (
    <PageIntro title={t.aboutSection.title} lead={t.profile.lead}>
      <p className="text-muted-foreground max-w-[37.25rem] text-[1.0625rem]/[1.5] tracking-[-0.01em] text-pretty">
        {t.profile.body}
      </p>
    </PageIntro>
  );
}

/* -------------------------------------------------------------------------- */
/* Sidebar                                                                    */
/* -------------------------------------------------------------------------- */

function AtAGlance() {
  // Timezone, locale and offset come from Laravel; see use-owner-time.ts.
  const { now, offsetLabel, clock, differenceLabel } = useOwnerTime();
  const t = useMessages();
  const years = yearsSince(CAREER_START, now ?? new Date());
  const time = clock && `${clock.hours}:${clock.minutes}`;

  const facts: readonly { label: string; value: ReactNode }[] = [
    { label: t.aboutPage.role, value: t.profile.role },
    { label: t.aboutPage.basedIn, value: t.profile.location },
    { label: t.aboutPage.experience, value: t.aboutSection.years(years) },
    { label: t.aboutPage.focus, value: t.profile.focus },
    {
      label: t.aboutPage.localTime,
      value: (
        <>
          <span className="flex items-baseline gap-2">
            {offsetLabel}
            {time && (
              <time dateTime={time} className="text-muted-foreground tabular-nums">
                {time}
              </time>
            )}
          </span>
          {/* min-h reserves the line so the layout does not jump when the clock mounts. */}
          <span className="text-muted-foreground block min-h-5 text-xs">{differenceLabel}</span>
        </>
      ),
    },
  ];

  return (
    <section aria-labelledby="glance-title" className="card p-gutter md:p-8 xl:p-6">
      <h2 id="glance-title">
        <CellLabel>{t.aboutPage.atAGlance}</CellLabel>
      </h2>

      <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-5 xl:flex xl:flex-col xl:gap-4">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-muted-foreground text-xs">{label}</dt>
            {/* Time-based values can differ from the prerendered HTML; the client value wins after mount. */}
            <dd className="mt-1 text-sm font-medium" suppressHydrationWarning>
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function OnThisPage() {
  const t = useMessages();

  return (
    <SideNav
      title={t.aboutPage.onThisPage}
      items={CHAPTERS.map(({ id, key }) => ({ id, label: t.aboutPage.chapters[key] }))}
      className="mt-3 max-xl:hidden"
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Chapters                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * A numbered chapter, laid out like a home page section: the heading in the gutter, then
 * its cards. scroll-mt clears the floating site header when jumping from the menu.
 */
function ChapterSection({
  index,
  description,
  action,
  children,
}: {
  index: number;
  description?: ReactNode;
  /** Something under the heading, such as a button. */
  action?: ReactNode;
  children: ReactNode;
}) {
  const { id, key } = CHAPTERS[index];
  const title = useMessages().aboutPage.chapters[key];

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 pt-6 first:pt-0 xl:first:pt-0">
      <div className={cn('pt-12 pb-6 md:pb-8 lg:pt-16', GUTTER)}>
        <SectionHeader
          id={`${id}-title`}
          eyebrow={
            <p
              className="glass text-muted-foreground inline-flex gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
              aria-hidden="true"
            >
              <span className="text-foreground tabular-nums">{pad(index + 1)}</span>
              {`/ ${pad(CHAPTERS.length)}`}
            </p>
          }
          title={title}
          description={description}
        />
        {action}
      </div>
      {children}
    </section>
  );
}

function WhatIDo() {
  const t = useMessages();

  return (
    <ChapterSection index={0}>
      <Cells columns={t.profile.focusAreas.length - 1} from="lg" as="dl">
        {t.profile.focusAreas.map(({ label, value }, index) => {
          const Icon = ICONS[index] ?? ICONS[0];

          return (
            <div
              key={label}
              className={cn(
                cell,
                isApart(index)
                  ? 'flex flex-col gap-3 lg:col-span-full lg:grid lg:grid-cols-[2.75rem_minmax(0,1fr)] lg:items-center lg:gap-x-5 lg:gap-y-0.5'
                  : 'flex flex-col gap-3',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  TINTS[index] ?? TINTS[0],
                  'mb-5 flex size-11 items-center justify-center rounded-2xl',
                  isApart(index) && 'lg:row-span-2 lg:mb-0',
                )}
              >
                <Icon className="size-5" />
              </span>
              <dt className="text-base font-medium tracking-[-0.015em]">{label}</dt>
              <dd className="text-muted-foreground text-sm/6 text-pretty">{value}</dd>
            </div>
          );
        })}
      </Cells>
    </ChapterSection>
  );
}

function HowIWork() {
  const t = useMessages();

  return (
    <ChapterSection index={1}>
      <Cells columns={3} from="lg" as="ol">
        {t.profile.principles.map(({ title, detail }, index) => (
          <li key={title} className={cell}>
            <p
              className="glass text-muted-foreground inline-flex rounded-full px-2.5 py-1 text-xs font-medium tabular-nums"
              aria-hidden="true"
            >
              {t.aboutPage.step(index + 1)}
            </p>
            <p className="mt-8 text-lg font-medium tracking-[-0.02em] text-balance">{title}</p>
            <p className="text-muted-foreground mt-2 text-sm/6 text-pretty">{detail}</p>
          </li>
        ))}
      </Cells>
    </ChapterSection>
  );
}

function Stack() {
  const t = useMessages();
  const labels = t.profile.stackGroups;

  return (
    <ChapterSection index={2} description={t.aboutPage.stackText}>
      <Cells columns={2} as="dl">
        {STACK_GROUPS.map(({ key, items }) => (
          <div key={key} className={cell}>
            <dt>
              <CellLabel>{labels[key]}</CellLabel>
            </dt>
            <dd className="mt-5">
              <ul className="flex flex-wrap gap-1.5" aria-label={labels[key]}>
                {items.map((item) => {
                  const focus = CURRENT_FOCUS.includes(item);

                  return (
                    <li
                      key={item}
                      className={cn(
                        'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
                        focus ? 'border-foreground bg-foreground text-background' : 'border-border bg-muted/60',
                      )}
                    >
                      {focus && (
                        <span
                          className="size-1.5 rounded-full bg-emerald-400 motion-safe:animate-pulse"
                          aria-hidden="true"
                        />
                      )}
                      {item}
                      {focus && <span className="sr-only">({t.aboutPage.nowFocus})</span>}
                    </li>
                  );
                })}
              </ul>
            </dd>
          </div>
        ))}
      </Cells>
    </ChapterSection>
  );
}

function Elsewhere() {
  const t = useMessages();

  return (
    <ChapterSection
      index={3}
      description={t.aboutPage.elsewhereText}
      action={
        <Button size="lg" className="mt-8 max-sm:h-12 max-sm:w-full" asChild>
          <a href={MAILTO}>
            <Mail aria-hidden="true" />
            {EMAIL}
          </a>
        </Button>
      }
    >
      <Cells columns={2} as="ul">
        {SOCIALS.map((social) => {
          const { href, label, handle, icon: Icon } = social;

          return (
            <li key={label} className="flex">
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  cell,
                  'group hover:bg-card relative isolate flex flex-1 items-center gap-4 overflow-hidden transition-[background-color,translate] motion-safe:hover:-translate-y-0.5',
                  focusRing,
                )}
              >
                <SocialGlow social={social} />
                <span
                  aria-hidden="true"
                  className="glass flex size-11 shrink-0 items-center justify-center rounded-2xl"
                >
                  <Icon className="size-5" />
                </span>
                <span className="text-sm font-medium">{label}</span>
                <span className="text-muted-foreground ml-auto truncate text-sm">{handle}</span>
                <span className="sr-only">{t.common.opensInNewTab}</span>
                <ArrowUpRight
                  className="text-subtle group-hover:text-foreground size-4 shrink-0 transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
            </li>
          );
        })}
      </Cells>
    </ChapterSection>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function AboutPage() {
  const t = useMessages();

  return (
    <>
      <Metadata title={t.nav.about} description={t.profile.aboutDescription} type="profile" pageType="ProfilePage" />

      <Intro />

      <div className={cn(SIDEBAR_GRID, 'pt-4 pb-24 lg:pb-32')}>
        {/* A card that stays in view beside the chapters on wide screens; above them below that. */}
        <aside className="max-xl:pb-4 xl:pt-16 xl:pl-8">
          <div className={cn(GUTTER, 'xl:sticky xl:top-24 xl:px-0')}>
            <AtAGlance />
            <OnThisPage />
          </div>
        </aside>

        <div className="min-w-0">
          <WhatIDo />
          <HowIWork />
          <Stack />
          <Elsewhere />
        </div>
      </div>
    </>
  );
}
