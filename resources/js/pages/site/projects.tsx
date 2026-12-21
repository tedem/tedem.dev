import { CodeText } from '@/components/site/code-text';
import { GUTTER } from '@/components/site/container';
import Metadata from '@/components/site/metadata';
import PageIntro from '@/components/site/page-intro';
import { ProductStatus } from '@/components/site/project-cells';
import { tryAven } from '@/components/site/terminal';
import { FiberCable } from '@/components/site/projects/fiber-cable';
import { LimonCheck } from '@/components/site/projects/limon-check';
import { Settiny } from '@/components/site/projects/settiny';
import { Button } from '@/ui/button';
import { FEATURED_PROJECTS, type FeaturedProject, projectUrl } from '@/content/projects';
import { formatPostDate, useLocale, useMessages, useStoryUrl } from '@/i18n';
import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { GitHubActivity } from '@/components/site/github-activity';
import type { GitHubContributions, GitHubRepository } from '@/types';
import { GitHub } from '@/components/shared/icons/brands';
import { ArrowRight, ArrowUpRight, Download, ShoppingBag, SquareTerminal, Star } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

/*
 * /projects: the products the owner runs (content/projects.ts), each across the full width,
 * then every public GitHub repository as a card with its social image. The repositories
 * come from the server (App\Support\GitHubRepositories), cached.
 */

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** A section with its heading in the gutter, as the chapters of /about are set. */
function Section({ id, title, text, children }: { id: string; title: string; text: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20">
      <div className={cn('pt-16 pb-6 md:pb-8 lg:pt-24', GUTTER)}>
        <h2 id={`${id}-title`} className="text-2xl/[1.25] font-medium tracking-[-0.03em] md:text-[1.75rem]/[1.2]">
          {title}
        </h2>
        <p className="text-muted-foreground mt-3 max-w-2xl text-[0.9375rem]/6 text-pretty">{text}</p>
      </div>
      {children}
    </section>
  );
}

/**
 * An app's download button. Until the download is ready it stays on the page, pressable by
 * no one, so it is clear the app is coming; set `ready` in content/projects.ts to open it.
 */
function DownloadButton({ download }: { download: NonNullable<FeaturedProject['download']> }) {
  const t = useMessages();

  if (!download.ready) {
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
      <a href={download.url}>
        <Download data-icon="inline-start" aria-hidden="true" />
        {t.projects.download}
      </a>
    </Button>
  );
}

/**
 * The same product for other software ("Flarum 2 version"), on its own page; until it is out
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
  const locale = useLocale();
  const copy = t.projects.items[project.key];
  const story = useStoryUrl(project.key);
  const showcase = Boolean(project.scene);

  return (
    <div data-cells="" className={cn(GUTTER, '[[data-cells]~&]:mt-3 md:[[data-cells]~&]:mt-4')}>
      <article className="card relative isolate grid overflow-hidden lg:grid-cols-2">
        {project.icon && (
          <img
            src={project.icon}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-20 -z-10 size-80 opacity-25 blur-3xl saturate-150 select-none dark:opacity-35"
          />
        )}
        <div className="flex flex-col gap-4 p-6 md:p-8 xl:p-10">
          <p className="glass w-fit rounded-full px-2.5 py-1 text-xs font-medium">
            <ProductStatus project={project} />
          </p>
          <h3 className="mt-6 flex items-center gap-3 text-2xl/[1.2] font-medium tracking-[-0.03em]">
            {/* The product's own icon; decorative, as its name follows. The icons carry their own margin. */}
            {project.icon && <img src={project.icon} alt="" width={56} height={56} className="-my-2 -ml-1.5 size-14" />}
            {project.name}
          </h3>
          <p className="text-muted-foreground max-w-xl text-base/7 text-pretty">
            <CodeText>{copy.summary}</CodeText>
          </p>
        </div>

        {/* Where there is a live scene, it is the panel: it fills it to the edges, and what there is
          to go on stands on a shelf at its foot (`shelf` in app.css). Netwend's cable is dark in
          both themes, so its shelf is too. */}
        <div
          className={cn(
            'relative isolate m-2 flex flex-col overflow-hidden rounded-[1.25rem]',
            showcase
              ? 'glass-rim justify-end [clip-path:inset(0_round_1.25rem)]'
              : 'bg-muted/55 justify-center dark:bg-white/[0.03]',
          )}
        >
          {project.scene === 'fiber-cable' && <FiberCable className="absolute inset-0 -z-10" />}
          {project.scene === 'limon-check' && <LimonCheck />}
          {/* The part of the scene that nothing stands on. */}
          {showcase && project.scene !== 'limon-check' && <div className="h-52 sm:h-68" />}
          <div className={cn(project.scene === 'fiber-cable' && 'dark text-foreground [&>.shelf]:[--shelf:#0a0e15]')}>
            <div className={cn('flex flex-col gap-6 p-5 md:p-7 xl:p-8', showcase && 'shelf')}>
              {project.image && (
                <img
                  src={project.image}
                  alt={'imageAlt' in copy ? copy.imageAlt : ''}
                  width={1200}
                  height={600}
                  loading="lazy"
                  decoding="async"
                  className="border-border aspect-[2/1] w-full rounded-2xl border object-cover"
                />
              )}
              <ul className="flex flex-wrap gap-2" aria-label={project.name}>
                {copy.tags.map((tag) => (
                  <li
                    key={tag}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs font-medium',
                      showcase ? 'glass' : 'bg-surface/70 text-muted-foreground',
                    )}
                  >
                    {tag}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <span className="text-muted-foreground text-sm">{project.platform ?? project.host}</span>
                {/* Two groups that wrap as wholes: where to read and go, then what to buy. */}
                <div className="flex flex-wrap gap-3">
                  <div className="flex flex-wrap gap-3">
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
                    ) : project.status === 'soon' ? (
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
                    {project.siblings?.map((sibling) => (
                      <SiblingButton key={sibling.platform} sibling={sibling} />
                    ))}
                    {project.download && <DownloadButton download={project.download} />}
                  </div>
                  {project.editions && (
                    <div className="flex flex-wrap gap-3">
                      {project.editions.map((edition) => (
                        <Button key={edition.name} asChild>
                          <a href={edition.url} target="_blank" rel="noopener noreferrer">
                            <ShoppingBag data-icon="inline-start" aria-hidden="true" />
                            {t.projects.buy(edition.name)}
                            <span className="sr-only"> {t.common.opensInNewTab}</span>
                          </a>
                        </Button>
                      ))}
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
 * name. Also shown when an image does not load.
 */
function RepositoryCover({ repository }: { repository: GitHubRepository }) {
  const hue = coverHue(repository.name);

  return (
    <span
      className="absolute inset-0 -z-10 flex flex-col justify-between p-6 text-white md:p-8"
      style={{
        background: [
          `radial-gradient(90% 120% at 100% 0%, oklch(0.68 0.15 ${hue + 35}) 0%, transparent 60%)`,
          `radial-gradient(80% 110% at 0% 100%, oklch(0.36 0.11 ${hue - 25}) 0%, transparent 65%)`,
          `oklch(0.47 0.12 ${hue})`,
        ].join(', '),
      }}
    >
      <GitHub className="size-6" />
      <span className="text-3xl/[1.1] font-medium tracking-[-0.04em] break-words md:text-4xl/[1.1]">
        {repository.name}
      </span>
    </span>
  );
}

/**
 * One repository as a card: its social image (2:1, as GitHub asks for them) or a cover, then
 * name and description, with language, stars and last push along the bottom.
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
        <span className="flex flex-1 flex-col gap-2 p-4 md:p-5">
          <span className="flex items-start justify-between gap-4 text-lg/[1.35] font-medium tracking-[-0.025em]">
            <span className="min-w-0 break-words">{repository.name}</span>
            <ArrowUpRight
              className="text-subtle group-hover:text-foreground mt-1 size-4 shrink-0 transition-[color,translate] motion-safe:group-hover:translate-x-px motion-safe:group-hover:-translate-y-px"
              aria-hidden="true"
            />
          </span>
          <span className="text-muted-foreground text-sm/6 text-pretty">
            {repository.description ?? t.projects.noDescription}
          </span>
          <span className="text-muted-foreground mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3 text-xs font-medium tabular-nums">
            {repository.language && (
              <span>
                <span className="sr-only">{t.projects.language}: </span>
                {repository.language}
              </span>
            )}
            {repository.stars > 0 && (
              <span className="flex items-center gap-1">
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

  return (
    <>
      <Metadata
        title={t.nav.projects}
        description={t.projects.description}
        pageType="CollectionPage"
        products={FEATURED_PROJECTS}
      />

      <PageIntro title={t.projects.title} lead={t.projects.description} />

      <Section id="products" title={t.projects.products} text={t.projects.productsText}>
        {/* Settiny has a page of its own making; any other product gets the plain two cells. */}
        {FEATURED_PROJECTS.map((project) =>
          project.key === 'settiny' ? (
            <Settiny key={project.key} project={project} />
          ) : (
            <Product key={project.key} project={project} />
          ),
        )}
      </Section>

      <Section id="open-source" title={t.projects.openSource} text={t.projects.openSourceText}>
        <div className={cn('pb-24 lg:pb-32', GUTTER)}>
          {repositories.length > 0 ? (
            <>
              {contributions && (
                <div className="card mb-3 p-6 md:mb-4 md:p-8">
                  <GitHubActivity calendar={contributions} />
                </div>
              )}
              <ul className="grid gap-3 md:grid-cols-2 md:gap-4">
                {repositories.map((repository) => (
                  <RepositoryCard key={repository.name} repository={repository} />
                ))}
              </ul>
              <div className="mt-6">
                <GitHubButton href={githubUrl} />
              </div>
            </>
          ) : (
            <div className="card flex flex-col items-start p-6 md:p-8">
              {contributions && (
                <GitHubActivity calendar={contributions} className="border-border mb-8 w-full border-b pb-8" />
              )}
              <p className="font-medium text-balance">{t.projects.emptyTitle}</p>
              <p className="text-muted-foreground mt-1 text-sm">{t.projects.emptyDetail}</p>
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
