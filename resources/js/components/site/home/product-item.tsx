import { groupItem, groupRow } from '@/components/site/home/group';
import { ProductStatus } from '@/components/site/project-cells';
import { type FeaturedProject, type FeaturedProjectKey, projectUrl } from '@/content/projects';
import { useLocale, useMessages, useStoryUrl } from '@/i18n';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { AppWindow, ArrowRight, ArrowUpRight, ChevronRight, Globe, Package, Palette } from 'lucide-react';

/** A product the section does not lead with. */
export type Product = FeaturedProject & { key: Exclude<FeaturedProjectKey, 'settiny'> };

const KIND_ICONS = { website: Globe, app: AppWindow, theme: Palette, package: Package };

/**
 * One product, as one link: to its story when it has one, otherwise to its own site. On a
 * phone a row (icon, name, one sentence, arrow); from md a card that also says which kind it
 * is and what it runs on. `className` places the card in the grid; `wide` is for one that has
 * a row to itself: its sentence stands beside its name.
 */
export function ProductItem({ project, className, wide }: { project: Product; className?: string; wide?: boolean }) {
  const t = useMessages();
  const locale = useLocale();
  const story = useStoryUrl(project.key);
  // An app links to its repository even before its release; a site that is not open yet has
  // nothing to link to.
  const linked = story !== null || project.kind === 'app' || project.status !== 'soon';
  const soon = project.status === 'soon';
  const kind = project.kind ?? 'website';
  const KindIcon = KIND_ICONS[kind];
  const Arrow = story ? ArrowRight : ArrowUpRight;
  const RowArrow = story ? ChevronRight : ArrowUpRight;

  const layout = cn(
    groupRow,
    'group h-full md:content-start',
    wide
      ? 'md:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)] md:gap-x-2'
      : 'md:grid-cols-[2rem_minmax(0,1fr)] md:grid-rows-[auto_auto_auto_1fr] md:gap-x-2',
    linked &&
      'hover:bg-foreground/[0.03] focus-visible:ring-ring transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset max-md:group-first/item:rounded-t-[1.75rem] max-md:group-last/item:rounded-b-[1.75rem] md:rounded-[1.75rem]',
  );

  const content = (
    <>
      <span className="text-muted-foreground col-span-full flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-medium max-md:hidden">
        <span className="glass text-foreground flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 whitespace-nowrap">
          <KindIcon className="size-3" aria-hidden="true" />
          {t.projects.kinds[kind]}
        </span>
        <span className="min-w-0 break-words">{project.platform ?? project.host}</span>
      </span>

      {/* Decorative: the name follows. */}
      <img
        src={project.icon}
        alt=""
        width={40}
        height={40}
        className="size-10 max-md:row-[1/span_3] md:mt-6 md:size-8 max-md:@max-3xs:row-[1]"
      />
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-base/6 font-medium tracking-[-0.02em] max-md:col-start-2 md:mt-6 md:text-lg/[1.35]">
        {project.name}
        {project.version && (
          <span className="text-muted-foreground text-xs tabular-nums">{t.projects.version(project.version)}</span>
        )}
      </span>
      <span
        className={cn(
          'text-muted-foreground text-sm/5 text-pretty max-md:col-start-2 max-md:mt-0.5 md:text-sm/6 max-md:@max-3xs:col-span-full max-md:@max-3xs:mt-2',
          wide ? 'md:mt-6' : 'md:col-span-full',
        )}
      >
        {t.projects.items[project.key].short}
      </span>
      {linked && !story && <span className="sr-only">{t.common.opensInNewTab}</span>}

      {/* On a phone its parts sit in the row itself: "soon" under the text, the arrow at the end. */}
      <span className="col-span-full flex min-h-10 items-center justify-between gap-4 self-end pt-2 text-xs font-medium max-md:contents">
        <span
          className={cn(
            'max-md:col-start-2 max-md:mt-1.5 max-md:text-xs max-md:@max-3xs:col-span-full',
            !soon && 'max-md:hidden',
          )}
        >
          <ProductStatus project={project} />
        </span>
        {linked && (
          <span
            aria-hidden="true"
            className="text-subtle md:glass md:group-hover:bg-foreground md:group-hover:text-background flex shrink-0 items-center justify-center transition-colors max-md:col-start-3 max-md:row-[1/span_3] md:size-8 md:rounded-full max-md:@max-3xs:row-[1]"
          >
            <RowArrow className="size-4 md:hidden" />
            <Arrow className="size-4 max-md:hidden" />
          </span>
        )}
      </span>
    </>
  );

  return (
    <li
      className={cn(
        groupItem,
        'group/item transition-[translate]',
        linked && 'md:motion-safe:hover:-translate-y-0.5',
        className,
      )}
    >
      {/* The product's own colors behind the card, from its icon blurred far out of shape, the
          way Liquid Glass lets content color the glass above it. */}
      <img
        src={project.icon}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-12 -z-10 size-60 opacity-30 blur-3xl saturate-150 select-none max-md:hidden dark:opacity-35"
      />
      {story ? (
        <Link prefetch href={story} className={layout}>
          {content}
        </Link>
      ) : linked ? (
        <a href={projectUrl(project, locale)} target="_blank" rel="noopener noreferrer" className={layout}>
          {content}
        </a>
      ) : (
        <div className={layout}>{content}</div>
      )}
    </li>
  );
}
