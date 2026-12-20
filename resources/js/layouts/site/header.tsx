import Container from '@/components/site/container';
import { LanguageMenu } from '@/components/site/language-picker';
import { DraggableMark } from '@/components/site/draggable-mark';
import { StatusStory } from '@/components/site/status-story';
import { Button } from '@/ui/button';
import { WORDMARK } from '@/content/profile';
import { useMessages, useRoutes, useSitePages } from '@/i18n';
import DashboardController from '@/actions/App/Http/Controllers/Admin/DashboardController';
import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, FolderGit2, House, type LucideIcon, Mail, Newspaper, UserRound } from 'lucide-react';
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
 * sub-pages ("/posts/my-post"). Route helpers may return absolute URLs, so only
 * the path is compared.
 */
function isActive(href: string, path: string, isHome: boolean) {
  const target = new URL(href, 'http://localhost').pathname;
  if (isHome) return path === target;
  return path === target || path.startsWith(`${target}/`);
}

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * The logo, when the owner has a status up: the mark sits in a ring (bright and turning
 * while there is something new, grey once seen) and opens the story; the name beside it
 * still goes home. The mark can still be dragged and thrown; a drag is not a click.
 */
function LogoWithStatus() {
  const routes = useRoutes();
  const { statuses } = usePage().props;

  return (
    <div className="flex items-center gap-3">
      <StatusStory statuses={statuses}>
        {({ start, hasNew, label }) => (
          <button
            type="button"
            onClick={start}
            aria-label={label}
            title={label}
            className={`touch-hit relative flex size-9 shrink-0 items-center justify-center ${focusRing}`}
          >
            <span aria-hidden="true" className="absolute inset-0 overflow-hidden">
              <span
                className={cn(
                  'absolute inset-[-50%]',
                  hasNew
                    ? 'bg-[conic-gradient(#22c55e,#3b82f6,#a855f7,#f59e0b,#22c55e)] motion-safe:animate-[spin_6s_linear_infinite]'
                    : 'bg-border',
                )}
              />
              <span className="bg-background absolute inset-[2px]" />
            </span>
            <DraggableMark className="size-[1.875rem] [&>span]:size-full [&>span]:text-[0.8125rem]" />
          </button>
        )}
      </StatusStory>
      <Link
        href={routes.home().url}
        className={`text-foreground touch-hit text-base font-semibold tracking-[-0.02em] ${focusRing}`}
      >
        {WORDMARK}
      </Link>
    </div>
  );
}

function Logo() {
  const routes = useRoutes();
  const { statuses } = usePage().props;

  if (statuses.length > 0) return <LogoWithStatus />;

  return (
    // Not draggable as a link: the browser would otherwise drag the URL instead of the mark.
    <Link
      href={routes.home().url}
      draggable={false}
      onDragStart={(event) => event.preventDefault()}
      className={`touch-hit flex items-center gap-3 [-webkit-user-drag:none] ${focusRing}`}
    >
      {/* 32px, the height of the buttons on the right, so both ends of the bar match.
          It can be dragged around and springs back (DraggableMark). */}
      <DraggableMark />
      <span className="text-foreground text-base font-semibold tracking-[-0.02em]">{WORDMARK}</span>
    </Link>
  );
}

function NavigationLinks({
  currentPath,
  className = '',
  onNavigate,
}: {
  currentPath: string;
  className?: string;
  onNavigate?: () => void;
}) {
  const navigation = useSitePages();

  return (
    <>
      {navigation.map(({ label, href }, index) => {
        const active = isActive(href, currentPath, index === 0);

        return (
          <Link
            prefetch
            key={label}
            href={href}
            aria-current={active ? 'page' : undefined}
            onClick={onNavigate}
            className={`text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground relative text-sm font-medium transition-colors ${focusRing} ${className}`}
          >
            {label}
          </Link>
        );
      })}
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

      {/* Only the owner has an account (registration is off), so visitors get no login
          button; signed in, the owner gets a way back to the admin. */}
      {auth.user && (
        <Button variant="outline" size="sm" asChild>
          <Link href={DashboardController().url}>{t.nav.admin}</Link>
        </Button>
      )}

      {/* The contact page, not a mailto: link, which does nothing without a mail app; the
          page has the address to copy and the other ways to reach me. Below md the tab
          bar's Contact tab does this job. */}
      <Button asChild size="sm" className="max-md:hidden">
        <Link href={routes.contact().url}>
          {t.nav.getInTouch}
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Header                                                                     */
/* -------------------------------------------------------------------------- */

export default function Header() {
  const t = useMessages();
  const { url } = usePage();
  const currentPath = url.split(/[?#]/)[0];

  // Below md the pages are in the tab bar at the bottom of the screen (TabBar), as in a
  // phone app, so the header keeps only the logo and the language. There the bottom rule
  // gives way to a soft fade, as Apple's scroll edge effect lifts a bar off the content.
  return (
    <header className="border-border bg-background/85 max-md:after:from-background/85 sticky top-0 z-50 border-b backdrop-blur-xl max-md:border-b-transparent max-md:after:pointer-events-none max-md:after:absolute max-md:after:inset-x-0 max-md:after:top-full max-md:after:h-4 max-md:after:bg-linear-to-b max-md:after:to-transparent">
      <Container>
        <div className="flex h-14 items-center gap-5 md:h-16">
          <Logo />

          {/* Desktop navigation, next to the logo as on laravel.com/cloud */}
          <nav aria-label={t.nav.main} className="hidden items-center gap-2 md:flex">
            {/* Full bar height, so the current page's line sits on the header's bottom rule,
                like the tabs on laravel.com/cloud. */}
            <NavigationLinks
              currentPath={currentPath}
              className="aria-[current=page]:after:bg-foreground flex h-16 items-center px-2 after:absolute after:inset-x-2 after:-bottom-px after:h-0.5"
            />
          </nav>

          <div className="ml-auto flex items-center gap-2">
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
 * the current tab dark in a pill of its own. Sized in px, not rem: like a native tab bar it
 * keeps its size when the reader enlarges text (app.css), where the labels would not fit.
 */
export function TabBar() {
  const t = useMessages();
  const pages = useSitePages();
  const { url } = usePage();
  const currentPath = url.split(/[?#]/)[0];

  return (
    <nav
      aria-label={t.nav.main}
      className="border-foreground/10 bg-background/60 fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+10px)] z-50 rounded-full border p-1 shadow-[0_10px_30px_-10px_rgb(0_0_0/0.25),inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur-xl backdrop-saturate-150 md:hidden dark:shadow-[0_10px_30px_-8px_rgb(0_0_0/0.6),inset_0_1px_0_rgb(255_255_255/0.08)]"
    >
      <ul className="grid grid-cols-5">
        {pages.map(({ label, href }, index) => {
          const active = isActive(href, currentPath, index === 0);
          const Icon = TAB_ICONS[index];

          return (
            <li key={href} className="flex">
              <Link
                prefetch
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'text-subtle aria-[current=page]:text-foreground aria-[current=page]:bg-foreground/10 flex h-[54px] flex-1 flex-col items-center justify-center gap-[3px] rounded-full text-[11px]/[13px] font-medium transition-colors [-webkit-tap-highlight-color:transparent] active:scale-95',
                  focusRing,
                )}
              >
                <Icon className="size-[20px]" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
