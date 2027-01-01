import { cell } from '@/components/site/cells';
import { GitHub } from '@/components/shared/icons/brands';
import type { FeaturedProject } from '@/content/projects';
import { useUpcoming } from '@/hooks/use-upcoming';
import { formatPostDate, useLocale, useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import type { GitHubRepository } from '@/types';
import { ArrowUpRight, BookMarked, Star } from 'lucide-react';
import type { ComponentType, ReactNode, SVGProps } from 'react';

/*
 * The cells of the home page's repositories, each one link, laid out like the post cells
 * (components/site/home/posts.tsx), and the badges that say whether a product is out.
 */

const body = cn(cell, 'group flex h-full w-full flex-col');

const link = cn(
  body,
  'hover:bg-card active:bg-muted focus-visible:ring-ring transition-[background-color,translate] outline-none focus-visible:ring-2 focus-visible:ring-inset motion-safe:hover:-translate-y-0.5',
);

const row =
  'text-muted-foreground flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs font-medium tabular-nums';

/** The kind of project, on a chip of glass, with its icon. */
function KindBadge({ icon: Icon, label }: { icon: ComponentType<SVGProps<SVGSVGElement>>; label: string }) {
  return (
    <span className="glass chip text-foreground">
      <Icon className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}

/*
 * The same tile before every repository's name: 24px in a box of 32px, as the product icons
 * carry a margin of their own, too. Decorative: The name follows.
 */
const icon = '-my-1.5 size-8 shrink-0 self-center';

function RepositoryIcon() {
  return (
    <span className={cn(icon, 'flex items-center justify-center')} aria-hidden="true">
      <span className="border-border bg-muted text-muted-foreground flex size-6 items-center justify-center rounded-sm border">
        <BookMarked className="size-3" />
      </span>
    </span>
  );
}

/** The bottom line of a cell: details on the left, the arrow to another site on the right. */
function Footer({ children }: { children?: ReactNode }) {
  return (
    <span className={cn(row, 'mt-auto pt-6')}>
      <span className="flex items-center gap-3">{children}</span>
      <span
        aria-hidden="true"
        className="glass group-hover:bg-foreground group-hover:text-background text-subtle flex size-8 shrink-0 items-center justify-center rounded-full transition-colors"
      >
        <ArrowUpRight className="size-4 transition-[translate] motion-safe:group-hover:translate-x-px motion-safe:group-hover:-translate-y-px" />
      </span>
    </span>
  );
}

/** "Live" with a small dot, for a product that is up; "Beta" for one that is open, but not finished. */
function LiveBadge({ beta }: { beta?: boolean }) {
  const t = useMessages();

  return (
    <span className="text-foreground flex items-center gap-1.5">
      <span className="bg-brand size-1.5 rounded-full" aria-hidden="true" />
      {beta ? t.projects.beta : t.projects.live}
    </span>
  );
}

/** "Coming soon" with an empty dot, for a product that isn't out yet. */
function SoonBadge() {
  const t = useMessages();

  return (
    <span className="text-foreground flex items-center gap-1.5">
      <span className="border-subtle size-1.5 rounded-full border" aria-hidden="true" />
      {t.projects.soon}
    </span>
  );
}

/** Whether a product is out: "Live", "Beta", or "Coming soon". */
export function ProductStatus({ project }: { project: FeaturedProject }) {
  const upcoming = useUpcoming();

  return upcoming(project.key) ? <SoonBadge /> : <LiveBadge beta={project.beta} />;
}

/** One repository as a cell, a link to it on GitHub. */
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
        <span className="mt-8 flex items-baseline gap-3 text-lg/[1.35] font-medium tracking-[-0.02em]">
          <RepositoryIcon />
          <span className="min-w-0 break-words">{repository.name}</span>
        </span>
        <span
          lang={repository.description ? 'en' : undefined}
          className="text-muted-foreground mt-2 line-clamp-3 text-sm/6 text-pretty"
        >
          {repository.description ?? t.projects.noDescription}
        </span>
        <span className="sr-only">{t.common.opensInNewTab}</span>
        <Footer>
          {repository.language && <span>{repository.language}</span>}
          {repository.stars > 0 && (
            <span className="flex items-center gap-1.5">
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
