import { CodeText } from '@/components/site/code-text';
import { cell } from '@/components/site/cells';
import { GitHub } from '@/components/shared/icons/brands';
import { type FeaturedProject, projectUrl } from '@/content/projects';
import { formatPostDate, useLocale, useMessages, useStoryUrl } from '@/i18n';
import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import type { GitHubRepository } from '@/types';
import { AppWindow, ArrowRight, ArrowUpRight, BookMarked, Globe, Package, Palette, Star } from 'lucide-react';
import type { ComponentType, ReactNode, SVGProps } from 'react';

/*
 * The cells of the home page's projects section: a product of the owner's and their
 * GitHub repositories, each one link: to a product's story when it has one, otherwise to the
 * project's own site. Laid out like the post
 * cells beside them (components/site/home/posts.tsx). A badge at the top says which kind
 * each one is, a website, an app, a package or a repository, so they do not blur together in one row.
 */

const body = cn(cell, 'group flex h-full w-full flex-col gap-4');

const link = cn(
  body,
  'hover:bg-card focus-visible:ring-ring transition-[background-color,translate] outline-none focus-visible:ring-2 focus-visible:ring-inset motion-safe:hover:-translate-y-0.5',
);

const row = 'text-muted-foreground flex items-center justify-between gap-4 text-xs font-medium tabular-nums';

/** The kind of project, on a chip of glass, with its icon: "Website" or "Repository". */
function KindBadge({ icon: Icon, label }: { icon: ComponentType<SVGProps<SVGSVGElement>>; label: string }) {
  return (
    <span className="glass text-foreground flex items-center gap-1.5 rounded-full px-2.5 py-1">
      <Icon className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}

/*
 * Every cell's name has an icon before it, 32 px: a product its own (content/projects.ts),
 * a repository the same tile for all, drawn here on the macOS grid the product icons use
 * (the tile 80% of the square, corners about a fifth of it), so the row lines up.
 * Decorative: the name follows.
 */
const icon = '-my-1.5 size-8 shrink-0 self-center';

function RepositoryIcon() {
  return (
    <span className={cn(icon, 'flex items-center justify-center')} aria-hidden="true">
      <span className="border-border bg-muted text-muted-foreground flex size-[26px] items-center justify-center rounded-md border">
        <BookMarked className="size-3.5" />
      </span>
    </span>
  );
}

/**
 * The bottom line of a cell: details on the left, the arrow on the right when it is a link;
 * pointing right for a page of this site, up and out for another site.
 */
function Footer({
  children,
  arrow = true,
  internal = false,
  className,
}: {
  children?: ReactNode;
  arrow?: boolean;
  internal?: boolean;
  className?: string;
}) {
  const Arrow = internal ? ArrowRight : ArrowUpRight;

  return (
    <span className={cn(row, 'mt-auto pt-2', className)}>
      <span className="flex items-center gap-3">{children}</span>
      {arrow && (
        <span
          aria-hidden="true"
          className="glass group-hover:bg-foreground group-hover:text-background text-subtle flex size-8 shrink-0 items-center justify-center rounded-full transition-colors"
        >
          <Arrow className="size-4 transition-[translate] motion-safe:group-hover:translate-x-px motion-safe:group-hover:-translate-y-px" />
        </span>
      )}
    </span>
  );
}

/** "Live" with a small dot, for a product that is up. */
export function LiveBadge() {
  const t = useMessages();

  return (
    <span className="text-foreground flex items-center gap-2">
      <span className="bg-brand size-1.5 rounded-full" aria-hidden="true" />
      {t.projects.live}
    </span>
  );
}

/** "Coming soon" with an empty dot, for a product that is not out yet. */
function SoonBadge() {
  const t = useMessages();

  return (
    <span className="text-foreground flex items-center gap-2">
      <span className="border-subtle size-1.5 rounded-full border" aria-hidden="true" />
      {t.projects.soon}
    </span>
  );
}

/** Whether a product is out: "Live" or "Coming soon". */
export function ProductStatus({ project }: { project: FeaturedProject }) {
  return project.status === 'soon' ? <SoonBadge /> : <LiveBadge />;
}

/**
 * One product as a cell. `wide`: it takes a whole row of the grid (the last one, when it
 * would sit alone), its name on the left and its summary, not cut short, on the right.
 */
export function ProductCell({ project, wide = false }: { project: FeaturedProject; wide?: boolean }) {
  const t = useMessages();
  const locale = useLocale();
  // A product with a story links to it, on this site. Otherwise an app links to its
  // repository even before its release; a site that is not open yet has nothing to link to.
  const story = useStoryUrl(project.key);
  const linked = story !== null || project.kind === 'app' || project.status !== 'soon';
  // Clear, so the bloom behind it shows; the list item underneath is the card's surface.
  const layout = cn(
    'hover:bg-foreground/[0.03]! bg-transparent!',
    wide && 'md:grid md:grid-cols-2 md:content-start md:gap-x-12',
  );

  const content = (
    <>
      <span className={cn(row, wide && 'md:col-span-2')}>
        {project.kind === 'app' ? (
          <KindBadge icon={AppWindow} label={t.projects.kinds.app} />
        ) : project.kind === 'theme' ? (
          <KindBadge icon={Palette} label={t.projects.kinds.theme} />
        ) : project.kind === 'package' ? (
          <KindBadge icon={Package} label={t.projects.kinds.package} />
        ) : (
          <KindBadge icon={Globe} label={t.projects.kinds.website} />
        )}
        <span>{project.platform ?? project.host}</span>
      </span>
      <span
        className={cn(
          'mt-6 flex items-baseline gap-2 text-lg/[1.35] font-medium tracking-[-0.02em] text-balance',
          wide && 'md:col-start-1 md:self-start',
        )}
      >
        {project.icon && <img src={project.icon} alt="" width={32} height={32} className={icon} />}
        {project.name}
        {project.version && (
          <span className="text-muted-foreground text-xs tabular-nums">{t.projects.version(project.version)}</span>
        )}
      </span>
      <span
        className={cn(
          'text-muted-foreground line-clamp-3 text-sm/6 text-pretty',
          wide && 'md:col-start-2 md:row-start-2 md:mt-6 md:line-clamp-none',
        )}
      >
        <CodeText>{t.projects.items[project.key].summary}</CodeText>
      </span>
      {linked && !story && <span className="sr-only">{t.common.opensInNewTab}</span>}
      <Footer arrow={linked} internal={story !== null} className={cn(wide && 'md:col-span-2')}>
        <ProductStatus project={project} />
      </Footer>
    </>
  );

  // The product's own colors behind the cell, from its icon blurred far out of shape, the
  // way Liquid Glass lets content color the glass above it (the chip and the arrow).
  const bloom = project.icon && (
    <img
      src={project.icon}
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute -top-20 -right-12 -z-10 size-60 opacity-30 blur-3xl saturate-150 select-none dark:opacity-35"
    />
  );

  return (
    <li className={cn('bg-surface relative isolate flex overflow-hidden rounded-[1.75rem]', wide && 'col-span-full')}>
      {bloom}
      {story ? (
        <Link prefetch href={story} className={cn(link, layout)}>
          {content}
        </Link>
      ) : linked ? (
        <a href={projectUrl(project, locale)} target="_blank" rel="noopener noreferrer" className={cn(link, layout)}>
          {content}
        </a>
      ) : (
        <div className={cn(body, layout)}>{content}</div>
      )}
    </li>
  );
}

export function RepositoryCell({ repository }: { repository: GitHubRepository }) {
  const t = useMessages();
  const locale = useLocale();

  return (
    <li className="flex">
      <a href={repository.url} target="_blank" rel="noopener noreferrer" className={link}>
        <span className={row}>
          <KindBadge icon={GitHub} label={t.projects.kinds.repository} />
          {repository.pushedAt && (
            <time dateTime={repository.pushedAt}>{formatPostDate(repository.pushedAt, locale)}</time>
          )}
        </span>
        <span className="mt-6 flex items-baseline gap-2 text-lg/[1.35] font-medium tracking-[-0.02em]">
          <RepositoryIcon />
          <span className="min-w-0 break-words">{repository.name}</span>
        </span>
        <span className="text-muted-foreground line-clamp-3 text-sm/6 text-pretty">
          {repository.description ?? t.projects.noDescription}
        </span>
        <span className="sr-only">{t.common.opensInNewTab}</span>
        <Footer>
          {repository.language && <span>{repository.language}</span>}
          {repository.stars > 0 && (
            <span className="flex items-center gap-1">
              <Star className="size-3" aria-hidden="true" />
              <span className="sr-only">{t.projects.stars(repository.stars)}</span>
              <span aria-hidden="true">{repository.stars}</span>
            </span>
          )}
        </Footer>
      </a>
    </li>
  );
}
