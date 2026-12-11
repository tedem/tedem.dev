import { cell, CellLabel, Cells } from '@/components/site/cells';
import { HomeSection } from '@/components/site/home/section';
import Metadata from '@/components/site/metadata';
import PageIntro from '@/components/site/page-intro';
import { LiveBadge } from '@/components/site/project-cells';
import { Calculator } from '@/components/site/projects/settiny';
import { Button } from '@/components/ui/button';
import { FEATURED_PROJECTS, projectUrl } from '@/content/projects';
import { useLocale, useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Globe,
  ShieldCheck,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';

/*
 * /projects/settiny: Settiny's story, for someone deciding whether to hire its maker. What
 * it is and how far it has come, the problem it answers, what 2.0 brought, how the move to
 * 2.0 was done, then a piece of it to try and the way to a project of one's own. Every claim
 * is one settiny.com or its repository bears out; the copy is in i18n/messages (productPages).
 */

const PROJECT = FEATURED_PROJECTS.find((project) => project.key === 'settiny')!;

/** One icon per item of productPages.settiny.release.items. */
const RELEASE_ICONS: readonly LucideIcon[] = [UserRound, Users, Globe, ShieldCheck];

/** What 2.0 is built with, as the tools name themselves. */
const STACK = ['Laravel', 'Inertia', 'React', 'Tailwind CSS', 'PostgreSQL', 'Cloudflare'] as const;

function Intro() {
  const t = useMessages();
  const locale = useLocale();
  const routes = useRoutes();
  const copy = t.productPages.settiny;

  return (
    <PageIntro title={copy.title} lead={copy.lead} className="pt-24 sm:pt-20 md:pt-32">
      {/* Drawn above the title, but after the lead in the page, so the h1 still opens it for
          assistive tech; the way back comes first. */}
      <div className="-order-1 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium">
        <Link
          prefetch
          href={routes.projects().url}
          className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          {t.productPages.back}
        </Link>
        <span className="flex items-center gap-2">
          {PROJECT.icon && <img src={PROJECT.icon} alt="" width={24} height={24} className="size-6" />}
          <span className="text-foreground">{PROJECT.name}</span>
        </span>
        <LiveBadge />
        {PROJECT.version && (
          <span className="border-settiny/30 text-settiny border px-1.5 py-0.5 tabular-nums">
            {t.projects.version(PROJECT.version)}
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:gap-2">
        <Button asChild size="lg" className="bg-settiny text-settiny-foreground hover:bg-settiny/90 max-sm:h-12">
          <a href={projectUrl(PROJECT, locale)} target="_blank" rel="noopener noreferrer">
            {t.projects.visit}
            <span className="sr-only"> {t.common.opensInNewTab}</span>
            <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
          </a>
        </Button>
        {PROJECT.browsePath && (
          <Button asChild size="lg" variant="outline" className="max-sm:h-12">
            <a href={projectUrl(PROJECT, locale, PROJECT.browsePath)} target="_blank" rel="noopener noreferrer">
              {t.projects.settiny.browsePlayers}
              <span className="sr-only"> {t.common.opensInNewTab}</span>
              <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
            </a>
          </Button>
        )}
      </div>
    </PageIntro>
  );
}

/** The figures, then the problem and the answer side by side. */
function Story() {
  const t = useMessages();
  const copy = t.productPages.settiny;

  return (
    <section aria-label={copy.figuresLabel} className="border-border border-t">
      <Cells as="dl" columns={t.projects.settiny.stats.length} from="md">
        {t.projects.settiny.stats.map(({ value, label }) => (
          <div key={label} className={cn(cell, 'flex flex-col-reverse justify-end gap-2')}>
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd className="text-settiny text-[2.5rem]/[1] font-medium tracking-[-0.04em] tabular-nums">{value}</dd>
          </div>
        ))}
      </Cells>

      <Cells columns={2} from="md">
        {[copy.problem, copy.solution].map(({ label, title, text }, index) => (
          <div key={label} className={cn(cell, 'relative isolate overflow-hidden')}>
            {/* The answer gets Settiny's sage wash; the problem stays plain. */}
            {index === 1 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_0%_0%,color-mix(in_oklab,var(--settiny)_14%,transparent),transparent_70%)]"
              />
            )}
            <CellLabel index={index + 1}>{label}</CellLabel>
            <h2 className="mt-10 text-2xl/[1.2] font-medium tracking-[-0.03em] text-balance">{title}</h2>
            <p className="text-muted-foreground mt-3 text-base/7 text-pretty">{text}</p>
          </div>
        ))}
      </Cells>
    </section>
  );
}

function Release() {
  const copy = useMessages().productPages.settiny.release;

  return (
    <HomeSection id="release" eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <Cells as="ul" columns={copy.items.length} from="lg" className="sm:grid-cols-2">
        {copy.items.map(({ title, text }, index) => {
          const Icon = RELEASE_ICONS[index] ?? UserRound;

          return (
            <li key={title} className={cell}>
              <Icon className="text-settiny size-5" aria-hidden="true" />
              <h3 className="mt-8 text-sm font-medium">{title}</h3>
              <p className="text-muted-foreground mt-2 text-sm/6 text-pretty">{text}</p>
            </li>
          );
        })}
      </Cells>
    </HomeSection>
  );
}

function Craft() {
  const copy = useMessages().productPages.settiny.craft;

  return (
    <HomeSection id="craft" eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <Cells as="ol" columns={2} from="md">
        {copy.items.map((item, index) => (
          <li key={item} className={cn(cell, 'flex gap-5')}>
            <span className="text-subtle text-xs font-medium tabular-nums" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <p className="text-sm/6 text-pretty">{item}</p>
          </li>
        ))}
      </Cells>

      <Cells columns={1}>
        <div className={cn(cell, 'flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6')}>
          <h3 className="text-muted-foreground shrink-0 text-xs font-medium">{copy.stackLabel}</h3>
          <ul className="flex flex-wrap gap-2">
            {STACK.map((tool) => (
              <li key={tool} className="border-border border px-2.5 py-1 text-xs font-medium">
                {tool}
              </li>
            ))}
          </ul>
        </div>
      </Cells>
    </HomeSection>
  );
}

/** A piece of Settiny to try, beside the way to a project of one's own. */
function Close() {
  const t = useMessages();
  const routes = useRoutes();
  const copy = t.productPages.settiny.cta;

  return (
    <section aria-labelledby="cta-title" className="border-border border-t">
      <Cells columns={2} from="lg">
        <Calculator project={PROJECT} />

        <div className={cn(cell, 'flex flex-col gap-6')}>
          <h2 id="cta-title" className="text-[2rem]/[1.1] font-medium tracking-[-0.04em] text-balance">
            {copy.title}
          </h2>
          <p className="text-muted-foreground text-base/7 text-pretty">{copy.text}</p>
          <Button asChild size="lg" className="mt-auto self-start">
            <Link href={routes.contact().url}>
              {t.hero.talkProject}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </Cells>
    </section>
  );
}

export default function SettinyPage() {
  const copy = useMessages().productPages.settiny;

  return (
    <>
      <Metadata title={`${PROJECT.name}: ${copy.title}`} description={copy.description} products={[PROJECT]} />

      <Intro />
      <Story />
      <Release />
      <Craft />
      <Close />
    </>
  );
}
