import { CodeText } from '@/components/site/code-text';
import { GUTTER, PAGE_BOTTOM, SECTION_TOP } from '@/components/site/container';
import Metadata from '@/components/site/metadata';
import PageIntro from '@/components/site/page-intro';
import { ProductStatus } from '@/components/site/project-cells';
import { tryAven } from '@/components/site/terminal-opener';
import { ProductDrawing } from '@/components/site/projects/drawings';
import { FiberCable } from '@/components/site/projects/fiber-cable';
import { SoloCheck } from '@/components/site/projects/solo-check';
import SectionHeader from '@/components/site/section-header';
import { Button } from '@/ui/button';
import { mailtoWithSubject } from '@/content/profile';
import { FEATURED_PROJECTS, type FeaturedProject, projectUrl } from '@/content/projects';
import { useUpcoming } from '@/hooks/use-upcoming';
import { formatPostDate, useLocale, useMessages, useStoryUrl, useRoutes } from '@/i18n';
import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { GitHubActivity } from '@/components/site/github-activity';
import type { GitHubContributions, GitHubRepository } from '@/types';
import { GitHub } from '@/components/shared/icons/brands';
import { ArrowRight, ArrowUpRight, Download, Mail, ShoppingBag, SquareTerminal, Star } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

/*
 * /projects: the products the owner runs (content/projects.ts), each across the full width,
 * then every public GitHub repository: two as large cards with their social images, the rest
 * as rows of one card, so the code doesn't outweigh the products. The repositories come from
 * the server (App\Support\GitHubRepositories), cached.
 */

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** A section of the page, opened as every section of the site is (SectionHeader). */
function Section({
  id,
  eyebrow,
  title,
  text,
  first = false,
  action,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  /** Follows the head of the page, which has room under it already. */
  first?: boolean;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} tabIndex={-1} className="scroll-mt-20 outline-none">
      <div className={cn('pb-8 md:pb-10', first ? 'pt-16' : SECTION_TOP, GUTTER)}>
        <SectionHeader id={`${id}-title`} eyebrow={eyebrow} title={title} description={text} action={action} />
      </div>
      {children}
    </section>
  );
}

/** How far the row's ends fade while there is more of it that way, in pixels. */
const FADE = 40;

const capsule =
  'glass text-muted-foreground hover:text-foreground active:text-foreground active:bg-foreground/10 touch-hit flex h-9 items-center gap-2 rounded-full pr-4 pl-3 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring';

/**
 * The quick way through a long page: every product and the open source part, one row of plain
 * links to their places. What they lead to can hold the focus, so the browser moves it along,
 * and the next Tab goes on from there. Too long for a phone, the row scrolls from edge to edge.
 */
function JumpRow() {
  const t = useMessages();
  const row = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const element = row.current;
    if (!element) return;

    const update = () => {
      const before = element.scrollLeft;
      const after = element.scrollWidth - element.clientWidth - before;
      element.style.setProperty('--fade-left', `${Math.min(FADE, Math.max(0, before))}px`);
      element.style.setProperty('--fade-right', `${Math.min(FADE, Math.max(0, after))}px`);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener('scroll', update, { passive: true });

    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', update);
    };
  }, []);

  return (
    <nav aria-label={t.projects.jump}>
      {/* The padding above and below leaves room for the glass's shadow, which the box would cut off. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- it hears of its links' focus */}
      <ul
        ref={row}
        role="list"
        // The browser leaves a link in place that is partly in view; this brings all of it clear of the fade.
        onFocus={({ target }) => {
          if (target.matches(':focus-visible')) target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }}
        className="no-scrollbar -mx-gutter px-gutter -mt-4 -mb-8 flex scroll-px-12 gap-2 overflow-x-auto overscroll-x-contain [mask-image:linear-gradient(to_right,transparent,#000_var(--fade-left,0px),#000_calc(100%-var(--fade-right,0px)),transparent)] pt-4 pb-8 md:-mx-12 md:px-12 lg:-mx-8 lg:px-8"
      >
        {FEATURED_PROJECTS.map((project) => (
          <li key={project.key} className="shrink-0">
            <a href={`#${project.key}`} className={capsule}>
              {project.icon && <img src={project.icon} alt="" width={24} height={24} className="size-6" />}
              {project.name}
            </a>
          </li>
        ))}
        <li className="shrink-0">
          <a href="#open-source" className={capsule}>
            <GitHub className="size-4" aria-hidden="true" />
            {t.projects.openSource}
          </a>
        </li>
      </ul>
    </nav>
  );
}

/**
 * An app's download button. Until the app is out it stays on the page, pressable by no one, so
 * it's clear the app is coming.
 */
function DownloadButton({ url, soon }: { url: string; soon: boolean }) {
  const t = useMessages();

  if (soon) {
    return (
      <Button disabled>
        <Download data-icon="inline-start" aria-hidden="true" />
        {t.projects.download}
        <span className="text-xs opacity-80">· {t.projects.downloadSoon}</span>
      </Button>
    );
  }

  return (
    <Button asChild>
      <a href={url}>
        <Download data-icon="inline-start" aria-hidden="true" />
        {t.projects.download}
      </a>
    </Button>
  );
}

/**
 * The same product for other software ("Flarum 2 version"), on its own page; until it's out
 * the button says so, but still opens the page, as the code is there to read.
 */
function SiblingButton({ sibling }: { sibling: NonNullable<FeaturedProject['siblings']>[number] }) {
  const t = useMessages();

  return (
    <Button variant="outline" asChild>
      <a href={sibling.url} target="_blank" rel="noopener noreferrer">
        <GitHub data-icon="inline-start" aria-hidden="true" />
        {t.projects.siblingOf(sibling.platform)}
        {sibling.status === 'soon' && <span className="text-xs opacity-80">· {t.projects.soon}</span>}
        <span className="sr-only"> {t.common.opensInNewTab}</span>
      </a>
    </Button>
  );
}

/**
 * A product as one card: what it is on the left, lit from behind by its own icon's colors;
 * where and what about on the right, on a panel inset in the card (corners 28px outside,
 * 20px in, so they stay concentric).
 */
function Product({ project }: { project: FeaturedProject }) {
  const t = useMessages();
  const routes = useRoutes();
  const locale = useLocale();
  const copy = t.projects.items[project.key];
  const soon = useUpcoming()(project.key);
  const story = useStoryUrl(project.key);
  const showcase = Boolean(project.scene);

  return (
    <div data-cells="" className={cn(GUTTER, '[[data-cells]~&]:mt-3 md:[[data-cells]~&]:mt-4')}>
      <article
        id={project.key}
        aria-labelledby={`${project.key}-title`}
        tabIndex={-1}
        className="card jump-target relative isolate grid grid-cols-1 overflow-hidden lg:grid-cols-2"
      >
        {project.icon && (
          <img
            src={project.icon}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-20 -z-10 size-80 opacity-25 blur-3xl saturate-150 select-none dark:opacity-35"
          />
        )}
        <div className="p-gutter flex flex-col md:p-8">
          <p className="glass chip">
            <ProductStatus project={project} />
          </p>
          <h3
            id={`${project.key}-title`}
            className="mt-8 flex items-center gap-3 text-2xl/[1.2] font-medium tracking-[-0.03em]"
          >
            {/* The product's own icon; decorative, as its name follows. The icons carry their own margin. */}
            {project.icon && <img src={project.icon} alt="" width={56} height={56} className="-my-2 -ml-1.5 size-14" />}
            {project.name}
          </h3>
          <p className="text-muted-foreground mt-3 max-w-xl text-base/7 text-pretty">
            <CodeText>{copy.summary}</CodeText>
          </p>
        </div>

        {/* Where there's a live scene, it's the panel: It fills it to the edges, and what there is
          to go on stands on a shelf at its foot (`shelf` in app.css). Netwend's cable is dark in
          both themes, so its shelf is too. The others have a line drawing over it instead
          (ProductDrawing). */}
        <div
          className={cn(
            'relative isolate m-2 flex flex-col overflow-hidden rounded-xl',
            showcase
              ? 'glass-rim justify-end [clip-path:inset(0_round_1.25rem)]'
              : 'bg-muted/55 justify-between dark:bg-white/[0.03]',
          )}
        >
          {project.scene === 'fiber-cable' && <FiberCable className="absolute inset-0 -z-10" />}
          {project.scene === 'solo-check' && <SoloCheck />}
          {!showcase && <ProductDrawing product={project.key} />}
          {/* The part of the scene that nothing stands on. */}
          {showcase && project.scene !== 'solo-check' && <div className="h-52 sm:h-68" />}
          <div className={cn(project.scene === 'fiber-cable' && 'dark text-foreground [&>.shelf]:[--shelf:#0a0e15]')}>
            <div className={cn('p-gutter flex flex-col gap-6 md:p-8', showcase && 'shelf')}>
              <ul role="list" className="flex flex-wrap gap-2" aria-label={project.name}>
                {copy.tags.map((tag) => (
                  <li key={tag} className={cn('chip', showcase ? 'glass' : 'bg-surface/70 text-muted-foreground')}>
                    {tag}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="text-muted-foreground text-sm">{project.platform ?? project.host}</span>
                {/* Two groups that wrap as wholes: where to read and go, then what to buy. */}
                <div className="flex min-w-0 flex-wrap gap-2">
                  <div className="flex min-w-0 flex-wrap gap-2">
                    {story && (
                      <Button variant="outline" asChild>
                        <Link prefetch href={story}>
                          {t.projects.readStory}
                          <ArrowRight data-icon="inline-end" aria-hidden="true" />
                        </Link>
                      </Button>
                    )}
                    {project.kind !== 'website' && project.url.startsWith('https://github.com/') ? (
                      <Button variant="outline" asChild>
                        <a href={project.url} target="_blank" rel="noopener noreferrer">
                          <GitHub data-icon="inline-start" aria-hidden="true" />
                          {t.projects.onGitHub}
                          <span className="sr-only"> {t.common.opensInNewTab}</span>
                        </a>
                      </Button>
                    ) : project.kind === 'theme' ? (
                      <Button variant="outline" asChild>
                        <a href={project.url} target="_blank" rel="noopener noreferrer">
                          {t.projects.onMyBBMods}
                          <span className="sr-only"> {t.common.opensInNewTab}</span>
                          <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
                        </a>
                      </Button>
                    ) : soon ? (
                      <Button variant="outline" disabled>
                        {t.projects.visit}
                        <span className="text-xs opacity-80">· {t.projects.visitSoon}</span>
                      </Button>
                    ) : (
                      <Button variant="outline" asChild>
                        <a href={projectUrl(project, locale)} target="_blank" rel="noopener noreferrer">
                          {t.projects.visit}
                          <span className="sr-only"> {t.common.opensInNewTab}</span>
                          <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
                        </a>
                      </Button>
                    )}
                    {project.inTerminal && (
                      <Button onClick={tryAven}>
                        <SquareTerminal data-icon="inline-start" aria-hidden="true" />
                        {t.projects.tryAven}
                      </Button>
                    )}
                    {project.marketplace && (
                      <Button variant="outline" asChild>
                        <a href={project.marketplace} target="_blank" rel="noopener noreferrer">
                          {t.projects.onMarketplace}
                          <span className="sr-only"> {t.common.opensInNewTab}</span>
                          <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
                        </a>
                      </Button>
                    )}
                    {soon && (
                      <Button variant="outline" asChild>
                        <Link prefetch href={routes.workshop().url}>
                          {t.workshop.follow}
                          <ArrowRight data-icon="inline-end" aria-hidden="true" />
                        </Link>
                      </Button>
                    )}
                    {project.siblings?.map((sibling) => (
                      <SiblingButton key={sibling.platform} sibling={sibling} />
                    ))}
                    {project.download && <DownloadButton url={project.download} soon={soon} />}
                  </div>
                  {project.editions && (
                    <div className="flex min-w-0 flex-wrap gap-2">
                      {project.editions.map((edition) => (
                        <Button key={edition.name} asChild>
                          <a href={edition.url} target="_blank" rel="noopener noreferrer">
                            <ShoppingBag data-icon="inline-start" aria-hidden="true" />
                            {t.projects.buy(edition.name, edition.platform)}
                            <span className="sr-only"> {t.common.opensInNewTab}</span>
                          </a>
                        </Button>
                      ))}
                      {project.siblings?.map(
                        ({ platform, ask }) =>
                          ask && (
                            <Button key={platform} variant="outline" asChild>
                              <a href={mailtoWithSubject(ask)}>
                                <Mail data-icon="inline-start" aria-hidden="true" />
                                {t.projects.askForPro(platform)}
                              </a>
                            </Button>
                          ),
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

/** The cover's hues, far enough apart that neighbors differ. */
const COVER_HUES = [165, 262, 25, 300, 215, 60, 345, 130];

/** Always the same hue for the same name. */
const coverHue = (name: string) =>
  COVER_HUES[Array.from(name).reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7) % COVER_HUES.length];

/**
 * What stands for a repository without a social image: its name on a color picked from the
 * name. Also shown when an image doesn't load.
 */
function RepositoryCover({ repository }: { repository: GitHubRepository }) {
  const hue = coverHue(repository.name);

  return (
    <span
      className="p-gutter absolute inset-0 -z-10 flex flex-col justify-between text-white md:p-8"
      style={{
        background: [
          `radial-gradient(90% 120% at 100% 0%, oklch(0.68 0.15 ${hue + 35}) 0%, transparent 60%)`,
          `radial-gradient(80% 110% at 0% 100%, oklch(0.36 0.11 ${hue - 25}) 0%, transparent 65%)`,
          `oklch(0.47 0.12 ${hue})`,
        ].join(', '),
      }}
    >
      <GitHub className="size-5" />
      <span className="text-[min(2rem,9.5vw)]/[1.1] font-medium tracking-[-0.04em] break-words md:text-[2.5rem]/[1.1]">
        {repository.name}
      </span>
    </span>
  );
}

/**
 * One repository as a card: its social image (2:1, as GitHub asks for them) or a cover, then
 * name and description, with language, stars, and last push along the bottom.
 */
function RepositoryCard({ repository }: { repository: GitHubRepository }) {
  const t = useMessages();
  const locale = useLocale();
  const image = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);

  // One that failed before the page came alive has already fired its error event.
  useEffect(() => {
    if (image.current?.complete && image.current.naturalWidth === 0) setFailed(true);
  }, []);

  return (
    <li className="flex">
      <a
        href={repository.url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn('group card flex w-full flex-col overflow-hidden p-2', focusRing)}
      >
        {/* The card's corner less its border and padding, so the two curves run side by side. */}
        <span
          className="glass-rim bg-muted relative isolate block aspect-[2/1] overflow-hidden rounded-[calc(1.75rem-9px)]"
          aria-hidden="true"
        >
          {!repository.image || failed ? (
            <RepositoryCover repository={repository} />
          ) : (
            <img
              ref={image}
              onError={() => setFailed(true)}
              src={repository.image}
              alt=""
              width={1280}
              height={640}
              loading="lazy"
              decoding="async"
              className="size-full object-cover transition-[scale] duration-500 ease-out motion-safe:group-hover:scale-[1.03]"
            />
          )}
        </span>
        <span className="flex flex-1 flex-col gap-2 p-4 md:p-6">
          <span className="flex items-start justify-between gap-3 text-lg/[1.35] font-medium tracking-[-0.025em]">
            <span className="min-w-0 break-words">{repository.name}</span>
            <ArrowUpRight
              className="text-subtle group-hover:text-foreground mt-0.5 size-5 shrink-0 transition-[color,translate] motion-safe:group-hover:translate-x-px motion-safe:group-hover:-translate-y-px"
              aria-hidden="true"
            />
          </span>
          <span
            lang={repository.description ? 'en' : undefined}
            className="text-muted-foreground text-sm/6 text-pretty"
          >
            {repository.description ?? t.projects.noDescription}
          </span>
          <span className="text-muted-foreground mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-4 text-xs font-medium tabular-nums">
            {repository.language && (
              <span>
                <span className="sr-only">{t.projects.language}: </span>
                {repository.language}
              </span>
            )}
            {repository.stars > 0 && (
              <span className="flex items-center gap-1.5">
                <Star className="size-3" aria-hidden="true" />
                <span className="sr-only">{t.projects.stars(repository.stars)}</span>
                <span aria-hidden="true">{repository.stars}</span>
              </span>
            )}
            {repository.pushedAt && (
              <span className="ml-auto">
                <span className="sr-only">{t.projects.updated}: </span>
                <time dateTime={repository.pushedAt}>{formatPostDate(repository.pushedAt, locale)}</time>
              </span>
            )}
          </span>
          <span className="sr-only">{t.common.opensInNewTab}</span>
        </span>
      </a>
    </li>
  );
}

/**
 * The repositories that keep a large card: the commit checker, which this site runs too, and
 * the theme its terminal wears.
 */
const HIGHLIGHTS = ['solo', 'aven'];
const HIGHLIGHT_COUNT = 2;

/** The highlights, topped up with the newest when one is missing, and the rest in their order. */
function splitRepositories(repositories: GitHubRepository[]) {
  const large = HIGHLIGHTS.flatMap((name) => repositories.find((repository) => repository.name === name) ?? [])
    .concat(repositories.filter(({ name }) => !HIGHLIGHTS.includes(name)))
    .slice(0, HIGHLIGHT_COUNT);

  return { large, rest: repositories.filter((repository) => !large.includes(repository)) };
}

/**
 * One repository as a row: name, one sentence, language, and last push. On a phone the
 * sentence goes under the name, and the date is left out; large text wraps the language too.
 */
function RepositoryRow({ repository }: { repository: GitHubRepository }) {
  const t = useMessages();
  const locale = useLocale();

  return (
    <li className="border-border not-first:border-t">
      <a
        href={repository.url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'group px-gutter hover:bg-foreground/[0.03] active:bg-foreground/[0.07] flex flex-wrap items-center gap-x-4 gap-y-1 py-4 transition-colors md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_6rem_1.25rem] md:gap-x-6 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)_6rem_1.25rem]',
          focusRing,
          'focus-visible:ring-offset-0 focus-visible:ring-inset',
        )}
      >
        <span className="min-w-0 grow basis-28 text-base/6 font-medium tracking-[-0.015em] wrap-anywhere">
          {repository.name}
        </span>
        <span
          lang={repository.description ? 'en' : undefined}
          className="text-muted-foreground line-clamp-2 text-sm/6 text-pretty max-md:order-last max-md:basis-full"
        >
          {repository.description ?? t.projects.noDescription}
        </span>
        <span className="text-muted-foreground flex flex-col items-end text-xs/5 font-medium tabular-nums">
          <span className="flex items-center gap-3">
            {repository.stars > 0 && (
              <span className="flex items-center gap-1.5">
                <Star className="size-3" aria-hidden="true" />
                <span className="sr-only">{t.projects.stars(repository.stars)}</span>
                <span aria-hidden="true">{repository.stars}</span>
              </span>
            )}
            {repository.language && (
              <span>
                <span className="sr-only">{t.projects.language}: </span>
                {repository.language}
              </span>
            )}
          </span>
          {repository.pushedAt && (
            <span className="max-md:hidden">
              <span className="sr-only">{t.projects.updated}: </span>
              <time dateTime={repository.pushedAt}>{formatPostDate(repository.pushedAt, locale)}</time>
            </span>
          )}
        </span>
        <ArrowUpRight
          className="text-subtle group-hover:text-foreground size-5 shrink-0 transition-[color,translate] motion-safe:group-hover:translate-x-px motion-safe:group-hover:-translate-y-px max-md:ml-auto"
          aria-hidden="true"
        />
        <span className="sr-only">{t.common.opensInNewTab}</span>
      </a>
    </li>
  );
}

function GitHubButton({ href }: { href: string }) {
  const t = useMessages();

  return (
    <Button variant="outline" asChild>
      <a href={href} target="_blank" rel="noopener noreferrer">
        {t.projects.allOnGitHub}
        <span className="sr-only"> {t.common.opensInNewTab}</span>
        <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
      </a>
    </Button>
  );
}

export default function ProjectsPage({
  repositories,
  githubUrl,
  contributions,
}: {
  repositories: GitHubRepository[];
  githubUrl: string;
  /** Null when the server has no GitHub token or GitHub has never answered. */
  contributions: GitHubContributions | null;
}) {
  const t = useMessages();
  const routes = useRoutes();
  const { large, rest } = splitRepositories(repositories);

  return (
    <>
      <Metadata
        title={t.nav.projects}
        description={t.projects.metaDescription}
        pageType="CollectionPage"
        products={FEATURED_PROJECTS}
      />

      <PageIntro title={t.projects.title} lead={t.projects.description}>
        <JumpRow />
      </PageIntro>

      <Section
        first
        id="products"
        eyebrow={t.projects.products}
        title={t.projects.productsText}
        text={t.projects.productsDetail}
        action={
          <Button variant="outline" asChild>
            <Link prefetch href={routes.workshop().url}>
              {t.projects.toWorkshop}
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
        }
      >
        {FEATURED_PROJECTS.map((project) => (
          <Product key={project.key} project={project} />
        ))}
      </Section>

      <Section
        id="open-source"
        eyebrow={t.projects.openSource}
        title={t.projects.openSourceTitle}
        text={t.projects.openSourceDetail}
      >
        <div className={cn(PAGE_BOTTOM, GUTTER)}>
          {repositories.length > 0 ? (
            <>
              {contributions && (
                <div className="card p-gutter mb-3 md:mb-4 md:p-8">
                  <GitHubActivity calendar={contributions} />
                </div>
              )}
              <ul role="list" className="grid gap-3 md:grid-cols-2 md:gap-4">
                {large.map((repository) => (
                  <RepositoryCard key={repository.name} repository={repository} />
                ))}
              </ul>
              {rest.length > 0 && (
                <ul role="list" className="card mt-3 overflow-hidden md:mt-4">
                  {rest.map((repository) => (
                    <RepositoryRow key={repository.name} repository={repository} />
                  ))}
                </ul>
              )}
              <div className="mt-6">
                <GitHubButton href={githubUrl} />
              </div>
            </>
          ) : (
            <div className="card p-gutter flex flex-col items-start md:p-8">
              {contributions && (
                <GitHubActivity calendar={contributions} className="border-border mb-8 w-full border-b pb-8" />
              )}
              <p className="font-medium text-balance">{t.projects.emptyTitle}</p>
              <p className="text-muted-foreground mt-2 text-sm">{t.projects.emptyDetail}</p>
              <div className="mt-6">
                <GitHubButton href={githubUrl} />
              </div>
            </div>
          )}
        </div>
      </Section>
    </>
  );
}
