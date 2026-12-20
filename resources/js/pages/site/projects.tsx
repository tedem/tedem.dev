import { CodeText } from '@/components/site/code-text';
import { cell, Cells } from '@/components/site/cells';
import { GUTTER } from '@/components/site/container';
import Metadata from '@/components/site/metadata';
import PageIntro from '@/components/site/page-intro';
import { ProductStatus } from '@/components/site/project-cells';
import { Settiny } from '@/components/site/projects/settiny';
import { Button } from '@/ui/button';
import { FEATURED_PROJECTS, type FeaturedProject, projectUrl } from '@/content/projects';
import { formatPostDate, useLocale, useMessages, useStoryUrl } from '@/i18n';
import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { GitHubActivity } from '@/components/site/github-activity';
import type { GitHubContributions, GitHubRepository } from '@/types';
import { GitHub } from '@/components/shared/icons/brands';
import { ArrowRight, ArrowUpRight, Download, ShoppingBag, Star } from 'lucide-react';
import type { ReactNode } from 'react';

/*
 * /projects: the products the owner runs (content/projects.ts), each across the full width,
 * then every public GitHub repository as a one-line row, like the post list on /posts. The
 * repositories come from the server (App\Support\GitHubRepositories), cached.
 */

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** A section with its heading in the gutter, as the chapters of /about are set. */
function Section({ id, title, text, children }: { id: string; title: string; text: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-border scroll-mt-16 border-t">
      <div className={cn('pt-12 pb-8 lg:pt-16', GUTTER)}>
        <h2 id={`${id}-title`} className="text-xl/[1.35] font-medium tracking-[-0.02em]">
          {title}
        </h2>
        <p className="text-muted-foreground mt-2 text-sm/6 text-pretty">{text}</p>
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

/** A product in two cells: what it is on the left, where and what about on the right. */
function Product({ project }: { project: FeaturedProject }) {
  const t = useMessages();
  const locale = useLocale();
  const copy = t.projects.items[project.key];
  const story = useStoryUrl(project.key);

  return (
    <Cells columns={2} from="lg">
      <div className={cn(cell, 'flex flex-col gap-4')}>
        <p className="text-xs font-medium">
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

      {/* What there is to go on, kept together in the middle of the cell rather than spread to
          its edges, under a picture of the product when there is one. */}
      <div className={cn(cell, 'flex flex-col justify-center gap-6')}>
        {project.image && (
          <img
            src={project.image}
            alt={'imageAlt' in copy ? copy.imageAlt : ''}
            width={1200}
            height={600}
            loading="lazy"
            decoding="async"
            className="border-border aspect-[2/1] w-full border object-cover"
          />
        )}
        <ul className="flex flex-wrap gap-2" aria-label={project.name}>
          {copy.tags.map((tag) => (
            <li key={tag} className="border-border text-muted-foreground border px-2.5 py-1 text-xs font-medium">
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
              {project.marketplace && (
                <Button asChild>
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
    </Cells>
  );
}

/**
 * One repository as a row: name and description, language, stars, last push, arrow. Below
 * md the name and description come first and the three details share the line under them.
 */
function RepositoryRow({ repository }: { repository: GitHubRepository }) {
  const t = useMessages();
  const locale = useLocale();
  const detail = 'text-muted-foreground text-sm/5 tracking-[-0.02em] tabular-nums';

  return (
    <li className="border-border border-b">
      <a
        href={repository.url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'group grid grid-cols-[auto_auto_minmax(0,1fr)] gap-x-4 gap-y-2 py-5 md:grid-cols-[minmax(0,1fr)_7rem_4rem_7rem_1rem] md:items-center md:gap-x-8',
          focusRing,
        )}
      >
        <span className="col-span-3 flex min-w-0 flex-col gap-1 md:col-span-1">
          <span className="text-base/6 font-medium tracking-[-0.025em] break-words">
            <span className="link-slide">{repository.name}</span>
          </span>
          <span className="text-muted-foreground text-sm/6 text-pretty">
            {repository.description ?? t.projects.noDescription}
          </span>
        </span>
        <span className={cn(detail, 'truncate')}>
          {repository.language && (
            <>
              <span className="sr-only">{t.projects.language}: </span>
              {repository.language}
            </>
          )}
        </span>
        <span className={cn(detail, 'flex items-center gap-1')}>
          <Star className="size-3.5" aria-hidden="true" />
          <span className="sr-only">{t.projects.stars(repository.stars)}</span>
          <span aria-hidden="true">{repository.stars}</span>
        </span>
        <span className={cn(detail, 'whitespace-nowrap')}>
          {repository.pushedAt && (
            <>
              <span className="sr-only">{t.projects.updated}: </span>
              <time dateTime={repository.pushedAt}>{formatPostDate(repository.pushedAt, locale)}</time>
            </>
          )}
        </span>
        <span className="sr-only">{t.common.opensInNewTab}</span>
        <ArrowUpRight
          className="text-subtle group-hover:text-foreground size-4 justify-self-end transition-[color,translate] group-hover:translate-x-px group-hover:-translate-y-px max-md:hidden"
          aria-hidden="true"
        />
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
        <div className={cn('border-border border-t pb-16 lg:pb-24', GUTTER)}>
          {contributions && <GitHubActivity calendar={contributions} className="border-border border-b py-8" />}
          {repositories.length > 0 ? (
            <>
              <ul>
                {repositories.map((repository) => (
                  <RepositoryRow key={repository.name} repository={repository} />
                ))}
              </ul>
              <div className="mt-8">
                <GitHubButton href={githubUrl} />
              </div>
            </>
          ) : (
            <div className="flex flex-col items-start py-12">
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
