import { groupItem, groupRow } from '@/components/site/home/group';
import { ProductPicture } from '@/components/site/home/product-picture';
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
 * phone a row (icon, name, one sentence, arrow); from md a card under a drawing of what it does,
 * that also says which kind it is and what it runs on. `className` places the card in the grid;
 * `wide` is for one that has a row to itself: its drawing stands beside the text, where there is
 * room for both (`@xl`). `wait` holds the drawing back a moment, in ms.
 */
export function ProductItem({
  project,
  className,
  wide,
  wait,
}: {
  project: Product;
  className?: string;
  wide?: boolean;
  wait?: number;
}) {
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
    'group h-full md:grid-cols-[2rem_minmax(0,1fr)] md:grid-rows-[auto_auto_1fr] md:content-start md:gap-x-2 md:pt-42 xl:pt-42',
    wide && 'md:@xl:pt-10 md:@xl:pl-[calc(50%+1rem)]',
    linked &&
      'hover:bg-foreground/[0.03] focus-visible:ring-ring transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset max-md:group-first/item:rounded-t-[1.75rem] max-md:group-last/item:rounded-b-[1.75rem] md:rounded-[1.75rem]',
  );

  const content = (
    <>
      {/* Over the drawing's corner. */}
      <span className="glass text-foreground absolute top-4 left-4 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap max-md:hidden">
        <KindIcon className="size-3" aria-hidden="true" />
        {t.projects.kinds[kind]}
      </span>

      {/* Decorative: the name follows. */}
      <img
        src={project.icon}
        alt=""
        width={40}
        height={40}
        className="size-10 max-md:row-[1/span_3] md:size-8 max-md:@max-3xs:row-[1]"
      />
      <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-base/6 font-medium tracking-[-0.02em] max-md:col-start-2 md:text-lg/[1.35]">
        {project.name}
        {project.version && (
          <span className="text-muted-foreground text-xs tabular-nums">{t.projects.version(project.version)}</span>
        )}
      </span>
      <span className="text-muted-foreground text-sm/5 text-pretty max-md:col-start-2 max-md:mt-0.5 md:col-span-full md:text-sm/6 max-md:@max-3xs:col-span-full max-md:@max-3xs:mt-2">
        {t.projects.items[project.key].short}
      </span>
      {linked && !story && <span className="sr-only">{t.common.opensInNewTab}</span>}

      {/* On a phone its parts sit in the row itself: "soon" under the text, the arrow at the end. */}
      <span className="col-span-full flex min-h-10 items-center justify-between gap-3 self-end pt-2 text-xs font-medium max-md:contents">
        <span
          className={cn(
            'max-md:col-start-2 max-md:mt-1.5 max-md:text-xs max-md:@max-3xs:col-span-full',
            'md:flex md:min-w-0 md:flex-wrap md:items-center md:gap-x-3 md:gap-y-1',
            !soon && 'max-md:hidden',
          )}
        >
          <ProductStatus project={project} />
          <span className="text-muted-foreground min-w-0 break-words max-md:hidden">
            {project.platform ?? project.host}
          </span>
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
        'group/item break-inside-avoid transition-[translate]',
        linked && 'md:motion-safe:hover:-translate-y-0.5',
        className,
      )}
    >
      <ProductPicture product={project.key} beside={wide} wait={wait} />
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
