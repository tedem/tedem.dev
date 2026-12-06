import { cell } from '@/components/site/cells';
import { GitHub } from '@/components/shared/icons/brands';
import { type FeaturedProject, projectUrl } from '@/content/projects';
import { formatPostDate, useLocale, useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import type { GitHubRepository } from '@/types';
import { ArrowUpRight, Globe, Star } from 'lucide-react';
import type { ComponentType, ReactNode, SVGProps } from 'react';

/*
 * The cells of the home page's projects section: a product of the owner's and their
 * GitHub repositories, each one link to the project's own site. Laid out like the post
 * cells beside them (components/site/home/posts.tsx). A badge at the top says which kind
 * each one is, a website or a repository, so the two do not blur together in one row.
 */

const link = cn(
  cell,
  'group hover:bg-card focus-visible:ring-ring flex h-full w-full flex-col gap-4 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset',
);

const row = 'text-muted-foreground flex items-center justify-between gap-4 text-xs font-medium tabular-nums';

/** The kind of project, framed, with its icon: "Website" or "Repository". */
function KindBadge({ icon: Icon, label }: { icon: ComponentType<SVGProps<SVGSVGElement>>; label: string }) {
  return (
    <span className="border-border text-foreground flex items-center gap-1.5 border px-2 py-1">
      <Icon className="size-3" aria-hidden="true" />
      {label}
    </span>
  );
}

/** The bottom line of a cell: details on the left, the arrow on the right. */
function Footer({ children }: { children?: ReactNode }) {
  return (
    <span className={cn(row, 'mt-auto pt-2')}>
      <span className="flex items-center gap-3">{children}</span>
      <ArrowUpRight
        className="text-subtle group-hover:text-foreground size-4 transition-[color,translate] motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
        aria-hidden="true"
      />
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

export function ProductCell({ project }: { project: FeaturedProject }) {
  const t = useMessages();
  const locale = useLocale();

  return (
    <li className="bg-background flex">
      <a href={projectUrl(project, locale)} target="_blank" rel="noopener noreferrer" className={link}>
        <span className={row}>
          <KindBadge icon={Globe} label={t.projects.kinds.website} />
          <span>{project.host}</span>
        </span>
        <span className="mt-6 flex items-baseline gap-2 text-lg/[1.35] font-medium tracking-[-0.02em] text-balance">
          {project.name}
          {project.version && (
            <span className="text-muted-foreground text-xs tabular-nums">{t.projects.version(project.version)}</span>
          )}
        </span>
        <span className="text-muted-foreground line-clamp-3 text-sm/6 text-pretty">
          {t.projects.items[project.key].summary}
        </span>
        <span className="sr-only">{t.common.opensInNewTab}</span>
        <Footer>
          <LiveBadge />
        </Footer>
      </a>
    </li>
  );
}

export function RepositoryCell({ repository }: { repository: GitHubRepository }) {
  const t = useMessages();
  const locale = useLocale();

  return (
    <li className="bg-background flex">
      <a href={repository.url} target="_blank" rel="noopener noreferrer" className={link}>
        <span className={row}>
          <KindBadge icon={GitHub} label={t.projects.kinds.repository} />
          {repository.pushedAt && (
            <time dateTime={repository.pushedAt}>{formatPostDate(repository.pushedAt, locale)}</time>
          )}
        </span>
        <span className="mt-6 text-lg/[1.35] font-medium tracking-[-0.02em] break-words">{repository.name}</span>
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
