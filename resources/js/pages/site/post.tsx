import BrandMark from '@/components/shared/brand-mark';
import ErrorBoundary from '@/components/shared/error-boundary';
import Comments from '@/components/site/comments';
import { cell, Cells } from '@/components/site/cells';
import { GUTTER, PAGE_BOTTOM, PAGE_TOP, SECTION_TOP } from '@/components/site/container';
import Metadata from '@/components/site/metadata';
import { readingProgress, ReadingMeter, useReadingPercent } from '@/components/site/post-insights';
import { QuoteSelection } from '@/components/site/quote-selection';
import { ShareIcons, useShareUrl } from '@/components/site/share';
import { Button } from '@/ui/button';
import { NAME } from '@/content/profile';
import { useActiveSection } from '@/hooks/use-active-section';
import { useReadTracker } from '@/hooks/use-read-tracker';
import { formatPostDate, useLocale, useMessages, useRoutes } from '@/i18n';
import { sectionTitle } from '@/components/site/section-header';
import { notify } from '@/lib/notice';
import { whenSettled } from '@/lib/settled';
import { cn } from '@/lib/utils';
import type { Post, PostComment, PostHeading, PostSummary } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, ListTree, Rss } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

/*
 * One post, laid out like a printed page on the canvas: a header with the
 * title, a summary, and labeled details, then the text with a sidebar beside it on wide
 * screens (contents, reading progress, author, sharing, subscribing), all of it on
 * cards. After it: the comments and more posts, on cards too. The text itself
 * is styled by .post-body in app.css; the HTML comes from App\Markdown\MarkdownRenderer,
 * and only admins can write posts.
 */

type PostPageProps = {
  post: Post;
  comments: PostComment[];
  newer: PostSummary | null;
  older: PostSummary | null;
};

const focusRing =
  'rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** A table of contents is only worth showing with at least this many headings. */
const MIN_OUTLINE = 2;

/* -------------------------------------------------------------------------- */
/* Reading progress                                                           */
/* -------------------------------------------------------------------------- */

/**
 * A hairline on the header's bottom rule that fills as the article is read. Along with
 * it, the browser tab's title counts down the minutes left ("3 dk. kaldı · Title"), says the
 * post was left half-read while the tab is in the background, and welcomes the reader back.
 * Reaching the end makes the line pulse once and shows a short thank-you. Decorative: The
 * scroll position already tells assistive tech where the reader is; the thank-you is a
 * polite status message.
 */
function ReadingProgress({
  target,
  title,
  minutes,
}: {
  target: React.RefObject<HTMLElement | null>;
  title: string;
  minutes: number;
}) {
  const t = useMessages();
  const { name } = usePage().props;
  const bar = useRef<HTMLDivElement>(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    let frame = 0;
    // The page's own title, as the title callback in app.tsx writes it. Built here rather
    // than read from document.title: After a visit from another page, the effect runs
    // before <Head> has replaced that page's title, so reading it would bring the old one back.
    const base = `${title} - ${name}`;
    let welcome: ReturnType<typeof setTimeout> | undefined;
    let welcoming = false;
    let settled = false;
    let done = false;
    let progress = 0;

    const setTitle = (next: string) => {
      if (document.title !== next) document.title = next;
    };

    const titleFor = () => {
      if (progress < 0.02 || progress >= 0.995) return base;
      const left = Math.max(1, Math.ceil(minutes * (1 - progress)));
      return `${t.posts.tab.left(left)} · ${title}`;
    };

    const update = () => {
      frame = 0;
      const element = target.current;
      // Until it's settled, the window still stands where the page before this one was scrolled to.
      if (!settled || !element || !bar.current) return;
      // A text that fits the window has no progress: no line, no minutes left, no thank-you.
      const measured = readingProgress(element);
      progress = measured ?? 0;
      bar.current.style.transform = `scaleX(${progress})`;

      if (!document.hidden && !welcoming) setTitle(titleFor());

      if (progress >= 0.995 && !done) {
        done = true;
        setFinished(true);
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (progress >= 0.02 && progress < 0.995) setTitle(`${t.posts.tab.paused} · ${title}`);
        return;
      }
      if (progress < 0.02 || progress >= 0.995) return setTitle(titleFor());
      welcoming = true;
      setTitle(`${t.posts.tab.welcome} · ${title}`);
      clearTimeout(welcome);
      welcome = setTimeout(() => {
        welcoming = false;
        setTitle(titleFor());
      }, 2000);
    };

    const cancel = whenSettled(() => {
      settled = true;
      update();
    });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancel();
      cancelAnimationFrame(frame);
      clearTimeout(welcome);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('visibilitychange', onVisibility);
      document.title = base;
    };
  }, [target, title, minutes, name, t]);

  // The thank-you goes away on its own.
  useEffect(() => {
    if (!finished) return;
    const timeout = setTimeout(() => setFinished(false), 3500);
    return () => clearTimeout(timeout);
  }, [finished]);

  return (
    <>
      {/* On the lower rim of the header's capsule, between its round ends, so the header itself
          fills up as the post is read. The boxes repeat the layout's frame and the header's
          place in it (layout.tsx, header.tsx). It comes after the header, so it lies over it, and
          under a sheet or dialog. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-[calc(3.75rem-2px)] z-50 md:top-[calc(4.25rem-2px)] lg:px-10 print:hidden"
      >
        <div className={cn('mx-auto max-w-7xl', GUTTER)}>
          <div className="mx-8 h-0.5">
            {/* Scaled from the script alone: A scale-x-* class would multiply with it. */}
            <div
              ref={bar}
              style={{ transform: 'scaleX(0)' }}
              className={cn(
                'bg-foreground h-full origin-left rounded-full',
                finished && 'motion-safe:animate-[reading-done_1.1s_ease-out]',
              )}
            />
          </div>
        </div>
      </div>

      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 top-[calc(3.5rem+0.75rem)] z-[60] flex justify-center px-4 md:top-[calc(4rem+0.75rem)] print:hidden"
      >
        {finished && (
          <p className="glass glass-thick chip motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 min-h-8">
            {t.posts.tab.finished}
          </p>
        )}
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Header                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * The summary's first sentence (or the part before a colon) in full color, the rest
 * muted, so the summary reads as a lead and its detail.
 */
function Lead({ text }: { text: string }) {
  const match = /^(.+?[.!?:…])\s+(\S.*)$/su.exec(text);

  if (!match) return <span className="text-foreground">{text}</span>;

  return (
    <>
      <span className="text-foreground">{match[1]}</span> {match[2]}
    </>
  );
}

/** A labeled detail under the title: a mono label above, the value under it. */
function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <dt className="text-muted-foreground text-xs font-medium">{label}</dt>
      <dd className="text-sm font-medium tabular-nums">{children}</dd>
    </div>
  );
}

/**
 * The title block: the path back to the list, the title on the inner pages' grid (it
 * lands where their titles do), the summary as a lead, and the details in a row.
 */
function PostHeader({ post, commentCount }: { post: Post; commentCount: number }) {
  const locale = useLocale();
  const t = useMessages();
  const routes = useRoutes();
  const updated = post.updatedAt && post.updatedAt !== post.publishedAt ? post.updatedAt : null;
  const link = cn(
    'decoration-border hover:decoration-foreground active:decoration-foreground underline underline-offset-4 transition-colors',
    focusRing,
  );

  return (
    <header className={cn('relative isolate pb-10 lg:pb-12', PAGE_TOP, GUTTER)}>
      <div className="relative">
        <nav aria-label={t.posts.breadcrumb} className="mb-6 flex">
          <ol className="glass chip min-h-8 whitespace-nowrap">
            <li>
              <Link
                href={routes.posts().url}
                className={cn(
                  'touch-hit text-muted-foreground hover:text-foreground active:text-foreground transition-colors',
                  focusRing,
                )}
              >
                {t.nav.posts}
              </Link>
            </li>
            <li aria-hidden="true" className="text-subtle">
              /
            </li>
            <li className="text-foreground tabular-nums" aria-current="page">
              <span className="sr-only">{t.posts.postCode} </span>#{post.publicId}
            </li>
          </ol>
        </nav>

        <h1
          id="post-title"
          className="max-w-4xl text-[min(2.5rem,11.5vw)]/[1.05] font-medium tracking-[-0.045em] text-balance sm:text-[3.5rem]/[1.02]"
        >
          {post.title}
        </h1>
      </div>

      {post.description && (
        <p className="text-muted-foreground text-lead mt-6 max-w-[37.25rem] tracking-[-0.01em] text-pretty">
          <Lead text={post.description} />
        </p>
      )}

      <dl className="mt-6 grid grid-cols-2 gap-6 sm:flex sm:flex-wrap sm:gap-x-16">
        <Detail label={t.posts.published}>
          <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt, locale)}</time>
        </Detail>
        {updated && (
          <Detail label={t.posts.updated}>
            <time dateTime={updated}>{formatPostDate(updated, locale)}</time>
          </Detail>
        )}
        <Detail label={t.posts.readingTime}>{t.common.minutes(post.readingMinutes)}</Detail>
        <Detail label={t.posts.author}>
          <Link href={routes.about().url} className={link}>
            {NAME}
          </Link>
        </Detail>
        <Detail label={t.comments.title}>
          <a
            href="#comments"
            className={link}
            aria-label={`${t.posts.jumpToComments} (${t.comments.count(commentCount)})`}
          >
            {t.comments.count(commentCount)}
          </a>
        </Detail>
      </dl>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* Table of contents                                                          */
/* -------------------------------------------------------------------------- */

/**
 * The sections, as links. In the sidebar the current one is marked by a short bar beside
 * it, inside the card.
 */
function OutlineLinks({
  outline,
  active,
  marker = false,
}: {
  outline: readonly PostHeading[];
  active?: string;
  marker?: boolean;
}) {
  return (
    <ol className="flex flex-col gap-4 max-lg:gap-0">
      {outline.map((heading) => {
        const current = heading.id === active;

        return (
          <li key={heading.id} className="relative">
            {marker && current && (
              <span aria-hidden="true" className="bg-foreground absolute inset-y-0.5 -left-3 w-[3px] rounded-full" />
            )}
            <a
              href={`#${heading.id}`}
              aria-current={current ? 'location' : undefined}
              className={cn(
                'block text-sm/5 font-medium tracking-[-0.01em] text-pretty transition-colors max-lg:py-3',
                heading.level === 3 && 'pl-4',
                current ? 'text-foreground' : 'text-muted-foreground hover:text-foreground active:text-foreground',
                focusRing,
              )}
            >
              {heading.text}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/** A disclosure above the text on narrower screens, where there's no sidebar. */
function OutlineDisclosure({ outline }: { outline: readonly PostHeading[] }) {
  const t = useMessages();

  return (
    <details className="group card mb-3 overflow-hidden md:mb-4 lg:hidden">
      <summary
        className={cn(
          'px-gutter flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-medium [&::-webkit-details-marker]:hidden',
          focusRing,
        )}
      >
        <span className="inline-flex items-center gap-2">
          <ListTree className="text-muted-foreground size-4" aria-hidden="true" />
          {t.posts.onThisPage}
        </span>
        <span className="text-muted-foreground text-xs font-medium tabular-nums" aria-hidden="true">
          {outline.length}
          <span className="ml-2 inline-block group-open:rotate-45 motion-safe:transition-transform">+</span>
        </span>
      </summary>
      <div className="border-border px-gutter border-t py-3">
        <OutlineLinks outline={outline} />
      </div>
    </details>
  );
}

/* -------------------------------------------------------------------------- */
/* Body                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * The name readers know a code block's language by. The highlighter labels blocks with its
 * grammar's name, so ```bash, ```sh, and ```zsh all arrive as "shellscript".
 */
const LANGUAGE_LABELS: Record<string, string> = {
  shellscript: 'bash',
  docker: 'dockerfile',
};

/** Lucide's copy and check icons, as markup: The bars are built outside React. */
const ICON_ATTRIBUTES =
  'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
const COPY_ICON = `<svg ${ICON_ATTRIBUTES}><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;
const COPIED_ICON = `<svg ${ICON_ATTRIBUTES}><path d="M20 6 9 17l-5-5"/></svg>`;

function languageLabel(language: string | undefined) {
  if (!language) return 'text';

  return LANGUAGE_LABELS[language] ?? language;
}

/**
 * Puts each code block in a box with a bar that names its language. Done in the HTML itself, so
 * the bars are there before the scripts are and don't push the text down when those start.
 */
function withCodeBars(html: string) {
  return html.replace(/<pre\b([^>]*)>[\s\S]*?<\/pre>/g, (pre, attributes: string) => {
    const language = languageLabel(/\bdata-language="([^"]*)"/.exec(attributes)?.[1]);

    return `<div class="code-block"><div class="code-block-bar"><span>${language}</span></div>${pre}</div>`;
  });
}

/**
 * Adds a copy button to the bar of each code block. The body is server HTML, so this works on
 * the DOM after it renders; a new post replaces the HTML, and the buttons are added again.
 */
function useCodeBlocks(body: React.RefObject<HTMLDivElement | null>, html: string) {
  const t = useMessages();

  useEffect(() => {
    const root = body.current;
    if (!root) return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    for (const bar of root.querySelectorAll<HTMLElement>('.code-block-bar')) {
      const pre = bar.nextElementSibling;
      if (!pre || bar.querySelector('button')) continue;

      // An icon button: Its name is read out and shown on hover. Copying swaps the icon
      // for a tick and says "Copied" through a live region, then puts both back.
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', t.posts.copyCode);
      button.title = t.posts.copyCode;
      button.innerHTML = COPY_ICON;

      const status = document.createElement('span');
      status.className = 'sr-only';
      status.setAttribute('role', 'status');

      let timer: ReturnType<typeof setTimeout> | undefined;
      button.addEventListener('click', async () => {
        try {
          // Without the line break that ends every block: Pasted into a terminal, it would run the command.
          await navigator.clipboard.writeText((pre.textContent ?? '').replace(/\n$/, ''));
          button.innerHTML = COPIED_ICON;
          button.title = t.posts.codeCopied;
          button.dataset.copied = 'true';
          status.textContent = t.posts.codeCopied;
          // Copied again, the tick stays its full time from now.
          clearTimeout(timer);
          timer = setTimeout(() => {
            button.innerHTML = COPY_ICON;
            button.title = t.posts.copyCode;
            delete button.dataset.copied;
            status.textContent = '';
          }, 2000);
          timers.push(timer);
        } catch {
          notify(t.posts.copyFailed);
        }
      });

      bar.append(button, status);
    }

    return () => timers.forEach(clearTimeout);
  }, [body, html, t]);
}

/**
 * Code blocks and tables that are wider than the column scroll sideways inside their box.
 * Those that do are made a named stop in the tab order, so the arrow keys can scroll them
 * without a mouse (WCAG 2.1.1); those that fit stay out of it. Checked again on resize.
 */
function useScrollableRegions(body: React.RefObject<HTMLDivElement | null>, html: string) {
  const t = useMessages();

  useEffect(() => {
    const root = body.current;
    if (!root) return;

    const regions = [...root.querySelectorAll<HTMLElement>('pre, .table-wrap')];
    const update = () => {
      for (const region of regions) {
        if (region.scrollWidth > region.clientWidth) {
          region.tabIndex = 0;
          // Not a region: Each would be a landmark, and a post can have a dozen.
          region.setAttribute('role', 'group');
          region.setAttribute(
            'aria-label',
            region.matches('pre') ? t.posts.codeRegion(languageLabel(region.dataset.language)) : t.posts.tableRegion,
          );
        } else {
          region.removeAttribute('tabindex');
          region.removeAttribute('role');
          region.removeAttribute('aria-label');
        }
      }
    };

    update();
    const observer = new ResizeObserver(update);
    regions.forEach((region) => observer.observe(region));

    return () => observer.disconnect();
  }, [body, html, t]);
}

/* -------------------------------------------------------------------------- */
/* Sidebar                                                                    */
/* -------------------------------------------------------------------------- */

function AuthorCard() {
  const t = useMessages();
  const routes = useRoutes();

  return (
    <Link href={routes.about().url} className={cn('group flex items-center gap-3', focusRing)}>
      <BrandMark className="size-10 text-sm" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="group-hover:text-primary text-sm font-medium transition-colors">{NAME}</span>
        <span className="text-muted-foreground truncate text-xs">{t.profile.role}</span>
      </span>
    </Link>
  );
}

function Subscribe() {
  const t = useMessages();
  const routes = useRoutes();

  return (
    <>
      <p className="text-muted-foreground text-sm/6 text-pretty">{t.posts.subscribe.text}</p>
      <Button asChild className="mt-6 w-full sm:max-lg:w-auto">
        {/* Plain anchor: The feed is XML, not an Inertia page. */}
        <a href={routes.feed().url}>
          <Rss data-icon="inline-start" aria-hidden="true" />
          {t.posts.subscribe.action}
        </a>
      </Button>
    </>
  );
}

/** One part of the sidebar, a card of its own, with a small label for a title. */
function SidebarSection({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="card p-6">
      <h2 id={id} className="text-muted-foreground mb-4 text-xs font-medium">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** How far the fades at the sidebar's top and bottom reach, in px. */
const FADE = 56;

/**
 * Fades a scrolling box into the canvas at the edges it goes on past, by as much as is
 * hidden there, so it never ends in a hard cut and nothing is dimmed at either end.
 */
function useEdgeFades(box: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = box.current;
    if (!element) return;

    const update = () => {
      const above = element.scrollTop;
      const below = element.scrollHeight - element.clientHeight - above;
      element.style.setProperty('--fade-top', `${Math.min(FADE, Math.max(0, above))}px`);
      element.style.setProperty('--fade-bottom', `${Math.min(FADE, Math.max(0, below))}px`);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    element.addEventListener('scroll', update, { passive: true });

    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', update);
    };
  }, [box]);
}

/**
 * Keeps the current section's link in view in a box that scrolls on its own, clear of its
 * fades. Moves the box alone, never the page, and only when the section changes.
 */
function useActiveInView(box: React.RefObject<HTMLElement | null>, active: string | undefined) {
  useEffect(
    // Once settled: Until then, the current section is the one where the last page was scrolled to.
    () =>
      whenSettled(() => {
        const element = box.current;
        const link = element?.querySelector('[aria-current="location"]');
        if (!element || !link) return;

        const frame = element.getBoundingClientRect();
        const { top, bottom } = link.getBoundingClientRect();
        const above = top - (frame.top + FADE);
        const below = bottom - (frame.bottom - FADE);
        const distance = above < 0 ? above : below > 0 ? below : 0;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // Also when the link is in view: That stops a glide still on its way to another one.
        element.scrollTo({
          top: element.scrollTop + distance,
          behavior: still || distance === 0 ? 'instant' : 'smooth',
        });
      }),
    [box, active],
  );
}

/**
 * Beside the text on wide screens: contents with the progress under them, the author with
 * sharing, and the feed. Pinned under the site header; when it's taller than the window it
 * scrolls on its own and fades out where there's more. A control focused with the keyboard
 * stops clear of the fades (scroll padding).
 */
function Sidebar({ post, text, url }: { post: Post; text: React.RefObject<HTMLElement | null>; url: string }) {
  const t = useMessages();
  const box = useRef<HTMLDivElement>(null);
  const ids = useMemo(() => post.outline.map((heading) => heading.id), [post.outline]);
  const active = useActiveSection(ids, { lastAtBottom: false });
  const percent = useReadingPercent(text, post.readingMinutes);
  const hasOutline = post.outline.length >= MIN_OUTLINE;

  useEdgeFades(box);
  useActiveInView(box, active);

  return (
    <aside aria-label={t.posts.aboutPost} className="hidden lg:block lg:pr-8 print:hidden">
      {/* The side padding leaves room for the cards' shadows, which the box would cut off. */}
      <div
        ref={box}
        className="no-scrollbar sticky top-28 -mx-4 max-h-[calc(100dvh-7rem)] scroll-py-16 overflow-y-auto [mask-image:linear-gradient(to_bottom,transparent,#000_var(--fade-top,0px),#000_calc(100%-var(--fade-bottom,0px)),transparent)] px-4 pb-4"
      >
        <div className="flex flex-col gap-4">
          {(hasOutline || percent !== null) && (
            <div className="card p-6">
              {hasOutline && (
                <nav aria-labelledby="sidebar-outline">
                  <h2 id="sidebar-outline" className="text-muted-foreground mb-4 text-xs font-medium">
                    {t.posts.onThisPage}
                  </h2>
                  <OutlineLinks outline={post.outline} active={active} marker />
                </nav>
              )}
              {percent !== null && (
                <div className={cn(hasOutline && 'border-border mt-6 border-t pt-6')}>
                  <ReadingMeter percent={percent} minutes={post.readingMinutes} />
                </div>
              )}
            </div>
          )}

          <div className="card p-6">
            <section aria-labelledby="sidebar-author">
              <h2 id="sidebar-author" className="text-muted-foreground mb-4 text-xs font-medium">
                {t.posts.writtenBy}
              </h2>
              <AuthorCard />
            </section>
            <section aria-labelledby="sidebar-share" className="border-border mt-6 border-t pt-6">
              {/* The icons bring room of their own, so 8px here looks like the 16px under the other labels. */}
              <h2 id="sidebar-share" className="text-muted-foreground mb-2 text-xs font-medium">
                {t.posts.share.title}
              </h2>
              <ShareIcons title={post.title} url={url} />
            </section>
          </div>

          <SidebarSection title={t.posts.subscribe.title} id="sidebar-subscribe">
            <Subscribe />
          </SidebarSection>
        </div>
      </div>
    </aside>
  );
}

/* -------------------------------------------------------------------------- */
/* More posts                                                                 */
/* -------------------------------------------------------------------------- */

function PostCard({ post, label }: { post: PostSummary; label: string }) {
  const locale = useLocale();
  const t = useMessages();
  const routes = useRoutes();

  return (
    <Link
      prefetch
      href={routes.post({ slug: post.slug, publicId: post.publicId }).url}
      className={cn(
        cell,
        'group hover:bg-card active:bg-muted flex h-full flex-1 flex-col transition-[background-color,translate] motion-safe:hover:-translate-y-0.5',
        focusRing,
        'rounded-2xl',
      )}
    >
      <span className="glass chip text-muted-foreground">{label}</span>
      <span className="mt-8 text-2xl/[1.25] font-medium tracking-[-0.03em] text-balance">
        <span className="link-slide">{post.title}</span>
      </span>
      {post.description && (
        <span className="text-muted-foreground mt-3 line-clamp-2 text-base/6 text-pretty">{post.description}</span>
      )}
      <span className="text-muted-foreground mt-auto flex items-center justify-between gap-4 pt-6 text-sm tabular-nums">
        <span>
          <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt, locale)}</time> ·{' '}
          {t.common.minutesRead(post.readingMinutes)}
        </span>
        <ArrowRight
          className="group-hover:text-foreground size-4 transition-[color,translate] motion-safe:group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </span>
    </Link>
  );
}

function MorePosts({ newer, older }: { newer: PostSummary | null; older: PostSummary | null }) {
  const t = useMessages();
  const routes = useRoutes();
  const posts = [older && { post: older, label: t.posts.older }, newer && { post: newer, label: t.posts.newer }].filter(
    (item) => item !== null,
  );

  return (
    <nav aria-labelledby="more-posts-title" className={PAGE_BOTTOM}>
      <div
        className={cn('flex flex-wrap items-end justify-between gap-x-12 gap-y-6 pb-8 md:pb-10', SECTION_TOP, GUTTER)}
      >
        <h2 id="more-posts-title" className={sectionTitle}>
          {t.posts.morePosts}
        </h2>
        <Button variant="outline" asChild>
          <Link href={routes.posts().url}>
            {t.common.allPosts}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {posts.length > 0 && (
        <Cells as="ul" columns={2} from="sm">
          {posts.map(({ post, label }) => (
            <li key={post.publicId} className="flex">
              <PostCard post={post} label={label} />
            </li>
          ))}
          {/* Keeps the row whole when there's only one neighbor. */}
          {posts.length === 1 && <li aria-hidden="true" className="max-sm:hidden" />}
        </Cells>
      )}
    </nav>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function PostPage({ post, comments, newer, older }: PostPageProps) {
  const t = useMessages();
  const routes = useRoutes();
  const article = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const hasOutline = post.outline.length >= MIN_OUTLINE;
  const commentCount = comments.reduce((total, comment) => total + 1 + comment.replies.length, 0);
  const url = useShareUrl(routes.post({ slug: post.slug, publicId: post.publicId }).url);

  const html = useMemo(() => withCodeBars(post.html), [post.html]);
  useCodeBlocks(body, html);
  useScrollableRegions(body, html);
  useReadTracker(article, post.publicId, post.readingMinutes);

  return (
    <>
      <Metadata
        title={post.title}
        description={post.description}
        type="article"
        pageType="BlogPosting"
        article={{
          publishedAt: post.publishedTime,
          updatedAt: post.updatedTime,
          image: post.image,
        }}
        image={{ url: post.image, alt: post.title }}
      />

      <ReadingProgress target={body} title={post.title} minutes={post.readingMinutes} />
      <QuoteSelection container={body} url={url} />

      <>
        <article ref={article} aria-labelledby="post-title">
          <PostHeader post={post} commentCount={commentCount} />

          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
            <div className={cn('min-w-0 pb-3 md:pb-4', GUTTER)}>
              {hasOutline && <OutlineDisclosure outline={post.outline} />}

              {/* The text on a card of its own, as a page of paper on the canvas. */}
              <div className="card p-gutter md:p-12">
                <div
                  ref={body}
                  className="post-body max-w-[44rem]"
                  // Rendered on the server from Markdown that only admins can write.
                  dangerouslySetInnerHTML={{ __html: html }}
                />

                {/* On wide screens the sidebar carries these. */}
                <footer className="border-border mt-16 flex max-w-[44rem] flex-col gap-8 border-t pt-8 lg:hidden">
                  <ShareIcons title={post.title} url={url} />
                  <div className="flex flex-col gap-4">
                    <AuthorCard />
                    <p className="text-muted-foreground text-sm/6 text-pretty">{t.profile.lead}</p>
                  </div>
                  <section aria-labelledby="footer-subscribe">
                    <h2 id="footer-subscribe" className="mb-2 text-sm font-medium">
                      {t.posts.subscribe.title}
                    </h2>
                    <Subscribe />
                  </section>
                </footer>
              </div>
            </div>

            <Sidebar key={post.publicId} post={post} text={body} url={url} />
          </div>
        </article>

        <div className={GUTTER}>
          <div className="card p-gutter md:p-12 lg:w-[calc(100%-20rem)] xl:w-[calc(100%-24rem)]">
            <div className="max-w-[44rem]">
              <ErrorBoundary fallback={<p className="text-muted-foreground">{t.comments.failed}</p>}>
                <Comments comments={comments} post={post} />
              </ErrorBoundary>
            </div>
          </div>
        </div>

        <MorePosts newer={newer} older={older} />
      </>
    </>
  );
}
