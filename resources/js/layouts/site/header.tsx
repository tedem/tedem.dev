import Container from '@/components/site/container';
import { LanguageMenu } from '@/components/site/language-picker';
import { GlidingPill } from '@/components/site/gliding-pill';
import { PostContents } from '@/components/site/post-contents';
import { DraggableMark } from '@/components/site/draggable-mark';
import { StatusStory } from '@/components/site/status-story';
import { Button } from '@/ui/button';
import { WORDMARK } from '@/content/profile';
import { type SitePage, useMessages, useRoutes, useSitePages } from '@/i18n';
import { useGlidingPill } from '@/hooks/use-gliding-pill';
import { useReadingSection } from '@/hooks/use-reading-section';
import { useLiveStatuses } from '@/hooks/use-live-statuses';
import type { Post, PostHeading, SiteStatus } from '@/types';
import DashboardController from '@/actions/App/Http/Controllers/Admin/DashboardController';
import { Link, usePage } from '@inertiajs/react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  FolderGit2,
  House,
  LayoutDashboard,
  type LucideIcon,
  Mail,
  Newspaper,
  UserRound,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* Content                                                                    */
/* -------------------------------------------------------------------------- */

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * A home page ("/", "/en") only matches itself; other items also match their
 * sub-pages ("/posts/a-post"). Route helpers may return absolute URLs, so only
 * the path is compared.
 */
function isActive(href: string, path: string, isHome: boolean) {
  const target = new URL(href, 'http://localhost').pathname;
  if (isHome) return path === target;
  return path === target || path.startsWith(`${target}/`);
}

/**
 * The position of the current page in the menu, null when it isn't in any part of it (404, legal
 * pages), and how its link says so: "page" on the page itself, "true" on one that belongs to it,
 * as the link then leads somewhere else.
 */
function useCurrentPage(pages: readonly SitePage[]) {
  const { url } = usePage();
  const path = url.split(/[?#]/)[0];
  const index = pages.findIndex(
    ({ href, includes }, position) =>
      isActive(href, path, position === 0) || (includes !== undefined && isActive(includes, path, false)),
  );
  const exact = index !== -1 && new URL(pages[index].href, 'http://localhost').pathname === path;

  return { current: index === -1 ? null : index, ariaCurrent: exact ? ('page' as const) : true };
}

/** A table of contents is only worth showing with at least this many headings (pages/site/post.tsx). */
const MIN_OUTLINE = 2;

const NO_OUTLINE: readonly PostHeading[] = [];

/** The post on this page, when it has contents to show in the header. */
function useOutlinedPost() {
  const { component, props } = usePage<{ post?: Post }>();
  const post = component === 'site/post' ? props.post : undefined;

  return post && post.outline.length >= MIN_OUTLINE ? post : null;
}

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * The name beside the mark. While a post is read it makes room for the section's name: It fades
 * out of the row, so what is left of the logo is the mark, and comes back in its old place.
 */
const wordmark = (reading: boolean) =>
  cn(
    'text-foreground text-base font-semibold tracking-[-0.02em] transition-[opacity,translate,visibility] duration-300 ease-out motion-reduce:transition-none',
    reading && 'pointer-events-none absolute left-full ml-3 -translate-y-2 opacity-0',
  );

/**
 * The logo, when the owner has a status up: The mark sits in a ring (bright and turning
 * while there's something new, gray once seen) and opens the story; the name beside it
 * still goes home. The mark can still be dragged and thrown; a drag isn't a click.
 */
function LogoWithStatus({
  reading,
  statuses,
  onPlaying,
}: {
  reading: boolean;
  statuses: SiteStatus[];
  onPlaying: (playing: boolean) => void;
}) {
  const routes = useRoutes();

  return (
    <div className="relative flex shrink-0 items-center gap-3">
      <StatusStory statuses={statuses} onPlaying={onPlaying}>
        {({ start, hasNew, label }) => (
          <button
            type="button"
            onClick={start}
            aria-label={label}
            title={label}
            className={`touch-hit relative flex size-9 shrink-0 items-center justify-center rounded-full ${focusRing}`}
          >
            <span aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-full">
              <span
                className={cn(
                  'absolute inset-[-50%]',
                  hasNew
                    ? 'bg-[conic-gradient(#22c55e,#3b82f6,#a855f7,#f59e0b,#22c55e)] motion-safe:animate-[spin_6s_linear_infinite]'
                    : 'bg-border',
                )}
              />
              <span className="bg-background absolute inset-[2px] rounded-full" />
            </span>
            <DraggableMark className="size-7 [&>span]:size-full [&>span]:text-xs" />
          </button>
        )}
      </StatusStory>
      {/* A link of its own here, so out of sight it's out of the tab order too. */}
      <Link href={routes.home().url} className={cn('touch-hit', wordmark(reading), reading && 'invisible', focusRing)}>
        {WORDMARK}
      </Link>
    </div>
  );
}

function Logo({ reading }: { reading: boolean }) {
  const routes = useRoutes();
  const live = useLiveStatuses();
  // One whose day ends while the story plays stays until the story is closed.
  const [playing, setPlaying] = useState<SiteStatus[] | null>(null);
  const statuses = playing ?? live;

  if (statuses.length > 0) {
    return (
      <LogoWithStatus reading={reading} statuses={statuses} onPlaying={(on) => setPlaying(on ? statuses : null)} />
    );
  }

  return (
    // Not draggable as a link: The browser would otherwise drag the URL instead of the mark.
    <Link
      href={routes.home().url}
      draggable={false}
      onDragStart={(event) => event.preventDefault()}
      className={cn(
        'touch-hit relative flex items-center gap-3 [-webkit-user-drag:none]',
        reading ? 'shrink-0 rounded-full' : 'min-w-0',
        focusRing,
      )}
    >
      {/* 32px, the height of the buttons on the right, so both ends of the bar match.
          It can be dragged around and springs back (DraggableMark). */}
      <DraggableMark />
      {/* Unseen while a post is read, but still the link's name. */}
      <span className={cn('truncate', wordmark(reading))}>{WORDMARK}</span>
    </Link>
  );
}

function NavigationLinks({ className }: { className?: string }) {
  const pages = useSitePages();
  const { current, ariaCurrent } = useCurrentPage(pages);
  const pill = useGlidingPill(current);

  return (
    <>
      {/* Keyed by position: the same elements in both languages, which the pill counts on. */}
      {pages.map(({ label, href }, index) => (
        <Link
          prefetch
          key={index}
          href={href}
          aria-current={index === current ? ariaCurrent : undefined}
          className={cn(
            'group/glide relative flex h-9 items-center rounded-full px-3 text-sm font-medium whitespace-nowrap transition-colors lg:px-4',
            index === current
              ? 'text-foreground'
              : 'text-muted-foreground hover:text-foreground hover:bg-foreground/5 active:bg-foreground/10',
            focusRing,
            className,
          )}
        >
          {index === current && <GlidingPill ref={pill} className={pillRim} />}
          {label}
        </Link>
      ))}
    </>
  );
}

function Actions() {
  const t = useMessages();
  const routes = useRoutes();
  const { auth } = usePage().props;

  return (
    <>
      <LanguageMenu />

      {/* Only the owner has an account (there's no sign-up), so visitors get no login
          button; signed in, the owner gets a way back to the admin. Below xl it's an icon,
          like the language beside it, which leaves room for the wordmark and the name of a
          post's section. */}
      {auth.user && (
        <Button variant="outline" size="sm" asChild className="max-xl:size-8 max-xl:px-0">
          <Link href={DashboardController().url} title={t.nav.admin}>
            <LayoutDashboard className="xl:hidden" aria-hidden="true" />
            <span className="max-xl:sr-only">{t.nav.admin}</span>
          </Link>
        </Button>
      )}

      {/* The contact page, not a mailto: link, which does nothing without a mail app; the
          page has the address to copy and the other ways to reach me. Below lg there's
          no room for it, and the menu's or the tab bar's "Contact" link does this job. */}
      <Button asChild size="sm" className="max-lg:hidden">
        <Link href={routes.contact().url}>
          {t.nav.getInTouch}
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Link>
      </Button>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Header                                                                     */
/* -------------------------------------------------------------------------- */

/** How long (ms) after the last scroll event the page counts as still. */
const STILL_AFTER = 260;

/**
 * Lights the header's rim while the page moves (`glass-light` in app.css): `--light` is how
 * far down the page the visitor is, `data-moving` is set until the page comes to rest. Both
 * are written to the element itself, so scrolling renders nothing in React.
 */
function useMovingLight() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = bar.current;
    if (!element) return;
    let rest: ReturnType<typeof setTimeout> | undefined;

    const place = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      const progress = room > 0 ? Math.min(1, Math.max(0, window.scrollY / room)) : 0;
      element.style.setProperty('--light', `${(progress * 100).toFixed(2)}%`);
    };
    const onScroll = () => {
      place();
      element.dataset.moving = '';
      clearTimeout(rest);
      rest = setTimeout(() => delete element.dataset.moving, STILL_AFTER);
    };

    place();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      clearTimeout(rest);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return bar;
}

/** Light on the upper rim of the current page's pill, in the header's glass and the tab bar's. */
const pillRim = 'shadow-[inset_0_1px_0_rgb(255_255_255/0.35)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]';

/**
 * What the header shows of a post being read. On a tablet the section's name needs more room
 * than the wordmark, so the links move over: They're measured just before the change and
 * slide from there after it.
 */
function useReading(outline: readonly PostHeading[]) {
  const links = useRef<HTMLElement>(null);
  const before = useRef<number[]>([]);
  const lefts = () => [...(links.current?.children ?? [])].map((link) => link.getBoundingClientRect().left);

  const state = useReadingSection(outline, () => {
    before.current = lefts();
  });

  useLayoutEffect(() => {
    const from = before.current;
    before.current = [];
    if (from.length === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const to = [...(links.current?.children ?? [])].map((link) => link.getBoundingClientRect().left);
    to.forEach((left, index) => {
      if (from[index] === left) return;
      links.current?.children[index].animate(
        { transform: [`translateX(${from[index] - left}px)`, 'none'] },
        { duration: 400, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' },
      );
    });
  }, [state.reading]);

  return { ...state, links };
}

export default function Header() {
  const t = useMessages();
  const { auth } = usePage().props;
  const bar = useMovingLight();
  const post = useOutlinedPost();
  const { reading, section, links } = useReading(post?.outline ?? NO_OUTLINE);

  // A capsule of glass (Liquid Glass, app.css) that floats over the page, which scrolls
  // under it. Its size never changes; while the page moves, a light runs along its rim.
  // Below md the pages are in the tab bar at the bottom of the screen (TabBar), as in a
  // phone app, so the header keeps only the logo and the language. While a post is read
  // below lg, the section's name takes the wordmark's place and opens the contents. What it
  // holds stands 8px from its ends, 12px from md. The gaps are half a gutter, 12px, so they
  // give way with enlarged text, and so does all of the bar from md (`bar-fit` in app.css).
  return (
    <header className="low:static pointer-events-none sticky top-0 z-50 pt-2 md:pt-3 print:static">
      <Container>
        <div
          ref={bar}
          className="glass glass-thick bar-fit group/bar pointer-events-auto relative flex h-13 items-center gap-[calc(var(--spacing-gutter)/2)] rounded-full px-2 md:h-14 md:gap-4 md:px-3"
        >
          <span
            aria-hidden="true"
            className="glass-light opacity-0 group-data-moving/bar:opacity-100 group-data-moving/bar:[transition-duration:150ms,180ms] motion-reduce:hidden"
          />
          <div
            className={cn(
              'relative flex min-w-0 items-center gap-[calc(var(--spacing-gutter)/2)]',
              reading && 'flex-1',
            )}
          >
            <Logo reading={reading} />
            {post && <PostContents key={post.publicId} post={post} section={section} reading={reading} />}
          </div>

          {/* Signed in, the links stand a little closer, which makes room for the way to the admin. */}
          <nav ref={links} aria-label={t.nav.main} className="isolate hidden items-center gap-1 md:flex">
            <NavigationLinks className={cn((auth.user || reading) && 'px-2', auth.user && 'lg:px-3 xl:px-4')} />
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Actions />
          </div>
        </div>
      </Container>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* Tab bar (below md)                                                         */
/* -------------------------------------------------------------------------- */

const TAB_ICONS: readonly LucideIcon[] = [House, UserRound, FolderGit2, Newspaper, Mail];

/**
 * The pages as a phone app's tab bar, below md: a capsule of frosted glass floating over the
 * content above the home indicator (safe-area inset), as in iOS 26, an icon over each label,
 * the current tab dark in a pill of its own. Sized in px, not rem: Like a native tab bar, it
 * keeps its size when the reader enlarges text (app.css), where the labels wouldn't fit.
 * In a very low window it stands at the page's end instead (`low` in app.css).
 * It's 64px high and 12px from the edges of the screen; what floats over it counts with both.
 */
export function TabBar() {
  const t = useMessages();
  const pages = useSitePages();
  const { current, ariaCurrent } = useCurrentPage(pages);
  const pill = useGlidingPill(current);

  return (
    <nav
      aria-label={t.nav.main}
      className="glass glass-thick low:static low:mx-3 low:mb-3 fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-50 rounded-full p-1 md:hidden print:hidden"
    >
      <ul className="isolate grid grid-cols-5">
        {pages.map(({ label, href }, index) => {
          const active = index === current;
          const Icon = TAB_ICONS[index];

          return (
            <li key={index} className="flex">
              <Link
                prefetch
                href={href}
                aria-current={active ? ariaCurrent : undefined}
                className={cn(
                  active ? 'text-foreground' : 'text-muted-foreground',
                  'group/glide relative flex h-[54px] flex-1 flex-col items-center justify-center gap-1 rounded-full [font-size:min(12px,3.4vw)] leading-[16px] font-medium transition-colors [-webkit-tap-highlight-color:transparent]',
                  focusRing,
                )}
              >
                {active && <GlidingPill ref={pill} className={pillRim} />}
                <span className="flex flex-col items-center gap-1 whitespace-nowrap transition-[scale] duration-200 ease-out motion-safe:group-active/glide:scale-95">
                  <Icon className="size-[20px]" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
