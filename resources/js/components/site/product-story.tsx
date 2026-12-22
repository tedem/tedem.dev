import { cell, CellLabel, Cells } from '@/components/site/cells';
import { CodeText } from '@/components/site/code-text';
import { GUTTER } from '@/components/site/container';
import { HomeSection } from '@/components/site/home/section';
import PageIntro from '@/components/site/page-intro';
import { ProductStatus } from '@/components/site/project-cells';
import { Button } from '@/ui/button';
import type { FeaturedProject } from '@/content/projects';
import { useMessages, useRoutes, useStoryUrl } from '@/i18n';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';

/*
 * The parts every product story page (pages/site/products) is built from, in the order they
 * come on the page: the intro with a scene of the product, the figures, the problem and the answer, how it was built,
 * and a closing pair of cells with the next story. Each product brings its own copy
 * (i18n/messages, productPages)
 * and its own colour, as a Tone of literal class names so Tailwind sees them.
 */

export type Tone = {
  /** Text in the product's colour: figures, icons. */
  text: string;
  /** The main button, in the product's colour or its own main button's. */
  button: string;
  /** A thin frame in the product's colour: the version tag. */
  border: string;
  /** The CSS variable of the colour, for the soft wash behind the answer. */
  wash: string;
};

/** "Visit site" and the like: a link that leaves the site, in a new tab. */
export function ExternalButton({
  href,
  children,
  className,
  variant,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  variant?: 'outline';
}) {
  const t = useMessages();

  return (
    <Button asChild size="lg" variant={variant} className={cn('max-sm:h-12', className)}>
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
        <span className="sr-only"> {t.common.opensInNewTab}</span>
      </a>
    </Button>
  );
}

export function StoryIntro({
  project,
  tone,
  title,
  lead,
  actions,
  scene,
}: {
  project: FeaturedProject;
  tone: Tone;
  title: string;
  lead: string;
  actions: ReactNode;
  /** The product itself, across the page under the intro: something to try (StoryScene). */
  scene?: ReactNode;
}) {
  const t = useMessages();
  const routes = useRoutes();

  return (
    <>
      <PageIntro title={title} lead={lead} className="pt-20 md:pt-28">
        {/* Drawn above the title, but after the lead in the page, so the h1 still opens it for
          assistive tech; the way back comes first. */}
        <div className="-order-1 flex flex-wrap items-center gap-2 text-xs font-medium">
          <Link
            prefetch
            href={routes.projects().url}
            className="glass text-muted-foreground hover:text-foreground touch-hit flex h-8 items-center gap-1.5 rounded-full px-3 transition-colors"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            {t.productPages.back}
          </Link>
          <span className="glass flex h-8 items-center gap-2 rounded-full pr-3 pl-1.5">
            {project.icon && <img src={project.icon} alt="" width={24} height={24} className="size-6" />}
            <span className="text-foreground">{project.name}</span>
          </span>
          <span className="glass flex h-8 items-center rounded-full px-3">
            <ProductStatus project={project} />
          </span>
          {project.version && (
            <span className={cn('flex h-8 items-center rounded-full border px-3 tabular-nums', tone.border, tone.text)}>
              {t.projects.version(project.version)}
            </span>
          )}
        </div>

        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:gap-2">{actions}</div>
      </PageIntro>
      {scene && <div className={GUTTER}>{scene}</div>}
    </>
  );
}

/**
 * The panel a story opens with. Its shape is the least it takes: `clip`, unlike `hidden`, lets
 * it grow with what stands in it when text is enlarged.
 */
export function StoryScene({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        // The rim over the shelf too, and the shelf in the color of the cards below it.
        'after:z-20! dark:[&_.shelf]:[--shelf:var(--surface)]',
        'glass-rim bg-surface relative isolate flex aspect-[4/5] flex-col justify-end overflow-clip rounded-[1.75rem] shadow-[0_12px_32px_-18px_rgb(0_0_0/0.25)] sm:aspect-[4/3] md:aspect-[16/10] lg:aspect-[16/7]',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** The figures in a row, then the problem and the answer side by side. */
export function StoryProblem({
  label,
  figures,
  problem,
  solution,
  tone,
}: {
  label: string;
  figures: readonly { value: string; label: string }[];
  problem: { label: string; title: string; text: string };
  solution: { label: string; title: string; text: string };
  tone: Tone;
}) {
  return (
    <section aria-label={label} className="pt-4">
      <Cells as="dl" columns={figures.length} from="md">
        {figures.map(({ value, label: name }) => (
          <div key={name} className={cn(cell, 'flex flex-col-reverse justify-end gap-2')}>
            <dt className="text-muted-foreground text-sm">{name}</dt>
            <dd className={cn('text-[min(2.5rem,11.5vw)]/[1] font-medium tracking-[-0.04em] tabular-nums', tone.text)}>
              {value}
            </dd>
          </div>
        ))}
      </Cells>

      <Cells columns={2} from="md">
        {[problem, solution].map(({ label: name, title, text }, index) => (
          <div key={name} className={cn(cell, 'relative isolate overflow-hidden')}>
            {/* The answer gets the product's wash; the problem stays plain. */}
            {index === 1 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10"
                style={{
                  background: `radial-gradient(120% 80% at 0% 0%, color-mix(in oklab, ${tone.wash} 14%, transparent), transparent 70%)`,
                }}
              />
            )}
            <CellLabel index={index + 1}>{name}</CellLabel>
            <h2 className="mt-10 text-2xl/[1.2] font-medium tracking-[-0.03em] text-balance">{title}</h2>
            <p className="text-muted-foreground mt-3 text-base/7 text-pretty">{text}</p>
          </div>
        ))}
      </Cells>
    </section>
  );
}

/** How it was built: numbered points two by two, then the tools on one line. */
export function StoryCraft({
  copy,
  stack,
}: {
  copy: { eyebrow: string; title: string; description: string; items: readonly string[]; stackLabel: string };
  stack: readonly string[];
}) {
  return (
    <HomeSection id="craft" eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <Cells as="ol" columns={2} from="md">
        {copy.items.map((item, index) => (
          <li key={item} className={cn(cell, 'flex gap-5')}>
            <span
              className="glass flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums"
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <p className="min-w-0 self-center text-[0.9375rem]/6 text-pretty">{item}</p>
          </li>
        ))}
      </Cells>

      <Cells columns={1}>
        <div className={cn(cell, 'flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6')}>
          <h3 className="text-muted-foreground shrink-0 text-xs font-medium">{copy.stackLabel}</h3>
          <ul className="flex flex-wrap gap-2">
            {stack.map((tool) => (
              <li key={tool} className="bg-muted/70 rounded-full px-3 py-1 text-xs font-medium">
                {tool}
              </li>
            ))}
          </ul>
        </div>
      </Cells>
    </HomeSection>
  );
}

/**
 * The last row: something of the product's, if there is any left to show, beside the next
 * product with a story; alone, that one takes the whole row, its button at the far end. The way
 * to a project of one's own is the footer's card, right below, so it is not repeated here.
 */
export function StoryClose({ next, children }: { next: FeaturedProject; children?: ReactNode }) {
  const t = useMessages();
  const story = useStoryUrl(next.key);

  return (
    <section aria-labelledby="next-title" className="pt-24 pb-24 lg:pt-32 lg:pb-32">
      <Cells columns={children ? 2 : 1} from="lg">
        {children}

        <div
          className={cn(
            cell,
            'relative isolate flex flex-col gap-4 overflow-hidden',
            !children && 'md:grid md:grid-cols-[minmax(0,1fr)_auto] md:gap-x-12',
          )}
        >
          {/* The next product's own colors, from its icon, as on its card on /projects. */}
          {next.icon && (
            <img
              src={next.icon}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-20 -z-10 size-80 opacity-25 blur-3xl saturate-150 select-none dark:opacity-35"
            />
          )}
          <CellLabel>{t.productPages.next}</CellLabel>
          <h2
            id="next-title"
            className={cn(
              'mt-6 flex items-center gap-3 text-2xl/[1.2] font-medium tracking-[-0.03em]',
              !children && 'md:col-start-1',
            )}
          >
            {next.icon && <img src={next.icon} alt="" width={56} height={56} className="-my-2 -ml-1.5 size-14" />}
            {next.name}
          </h2>
          <p className={cn('text-muted-foreground text-base/7 text-pretty', !children && 'max-w-2xl md:col-start-1')}>
            <CodeText>{t.projects.items[next.key].summary}</CodeText>
          </p>
          {story && (
            <Button
              asChild
              size="lg"
              className={cn('self-start max-sm:h-12', children ? 'mt-auto' : 'max-md:mt-2 md:self-end')}
            >
              <Link prefetch href={story}>
                {t.projects.readStory}
                <span className="sr-only">: {next.name}</span>
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>
      </Cells>
    </section>
  );
}
