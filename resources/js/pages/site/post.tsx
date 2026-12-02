import BrandMark from '@/components/shared/brand-mark';
import Comments from '@/components/site/comments';
import Metadata from '@/components/site/metadata';
import { ReadingMeter } from '@/components/site/post-insights';
import { ShareBar, ShareIcons, useShareUrl } from '@/components/site/share';
import { Button } from '@/components/ui/button';
import { NAME } from '@/content/profile';
import { useActiveSection } from '@/hooks/use-active-section';
import { useReadTracker } from '@/hooks/use-read-tracker';
import { formatPostDate, useLocale, useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import type { Post, PostComment, PostHeading, PostSummary } from '@/types';
import { Link } from '@inertiajs/react';
import { ArrowRight, ChevronRight, ListTree, Rss } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef } from 'react';

/*
 * One post, laid out like a printed page in a frame: ruled edges, a header with the
 * title, a summary and labelled details, then the text with a sidebar beside it on wide
 * screens (contents, reading progress, author, sharing, subscribing), each part split off
 * by a rule. After it: the comments and more posts, in the same frame. The text itself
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

/** Horizontal padding of every band in the frame; lines up with the site header's logo. */
const GUTTER = 'px-4 md:px-8 lg:px-16';

/* -------------------------------------------------------------------------- */
/* Frame                                                                      */
/* -------------------------------------------------------------------------- */

/** The page's frame: the site's width, ruled on both sides from wide screens up. */
function Frame({ children }: { children: ReactNode }) {
  return <div className="border-border mx-auto w-full max-w-7xl lg:border-x">{children}</div>;
}

/* -------------------------------------------------------------------------- */
/* Reading progress                                                           */
/* -------------------------------------------------------------------------- */

/**
 * A hairline under the sticky header that fills as the article is read. Decorative:
 * the scroll position already tells assistive tech where the reader is.
 */
function ReadingProgress({ target }: { target: React.RefObject<HTMLElement | null> }) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const element = target.current;
      if (!element || !bar.current) return;
      const { top, height } = element.getBoundingClientRect();
      const distance = height - window.innerHeight;
      const progress = distance <= 0 ? 1 : Math.min(1, Math.max(0, -top / distance));
      bar.current.style.transform = `scaleX(${progress})`;
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [target]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-16 z-40 h-0.5">
      <div ref={bar} className="bg-foreground h-full origin-left scale-x-0" />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Header                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * The summary's first sentence (or the part before a colon) in full colour, the rest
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

/** A labelled detail under the title: the label above, the value under it. */
function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-foreground text-sm font-medium">{label}</dt>
      <dd className="text-muted-foreground text-sm">{children}</dd>
    </div>
  );
}

function PostHeader({ post, commentCount }: { post: Post; commentCount: number }) {
  const locale = useLocale();
  const t = useMessages();
  const routes = useRoutes();
  const updated = post.updatedAt && post.updatedAt !== post.publishedAt ? post.updatedAt : null;
  const link = cn(
    'hover:text-foreground decoration-border hover:decoration-foreground underline underline-offset-4 transition-colors',
    focusRing,
  );

  return (
    <header className={cn('border-border border-b pt-12 pb-12 sm:pt-16 lg:pt-24 lg:pb-16', GUTTER)}>
      <nav aria-label={t.posts.breadcrumb}>
        <ol className="flex items-center gap-2 font-mono text-xs">
          <li>
            <Link
              href={routes.posts().url}
              className={cn('text-muted-foreground hover:text-foreground transition-colors', focusRing)}
            >
              ~/{t.paths.posts}
            </Link>
          </li>
          <li aria-hidden="true" className="text-muted-foreground/50">
            /
          </li>
          <li className="text-foreground tabular-nums" aria-current="page">
            <span className="sr-only">{t.posts.postCode} </span>#{post.publicId}
          </li>
        </ol>
      </nav>

      <h1
        id="post-title"
        className="mt-8 max-w-4xl text-[clamp(2rem,3.6vw,2.875rem)] leading-[1.12] font-medium tracking-[-0.03em] text-balance"
      >
        {post.title}
      </h1>

      {post.description && (
        <p className="text-muted-foreground mt-5 max-w-3xl text-lg leading-[1.6] text-pretty">
          <Lead text={post.description} />
        </p>
      )}

      <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-6 sm:flex sm:flex-wrap sm:gap-x-16">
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
 * The sections, as links. In the sidebar the current one is marked by a short bar that
 * sits on the sidebar's rule, the way a bookmark sticks out of a page.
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
    <ol className="flex flex-col gap-0.5">
      {outline.map((heading) => {
        const current = heading.id === active;

        return (
          <li key={heading.id} className="relative">
            {marker && current && (
              <span
                aria-hidden="true"
                className="bg-foreground absolute top-1.5 bottom-1.5 -left-[calc(2rem+1.5px)] w-0.5"
              />
            )}
            <a
              href={`#${heading.id}`}
              aria-current={current ? 'location' : undefined}
              className={cn(
                'block py-1 text-sm leading-6 text-pretty transition-colors',
                heading.level === 3 && 'pl-4 text-[0.8125rem]',
                current ? 'text-foreground font-medium' : 'text-muted-foreground hover:text-foreground',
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

/** A disclosure above the text on narrower screens, where there is no sidebar. */
function OutlineDisclosure({ outline }: { outline: readonly PostHeading[] }) {
  const t = useMessages();

  return (
    <details className="group border-border mb-10 border lg:hidden">
      <summary
        className={cn(
          'flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden',
          focusRing,
        )}
      >
        <span className="inline-flex items-center gap-2">
          <ListTree className="text-muted-foreground size-4" aria-hidden="true" />
          {t.posts.onThisPage}
        </span>
        <span className="text-muted-foreground font-mono text-xs tabular-nums" aria-hidden="true">
          {outline.length}
          <span className="ml-2 inline-block transition-transform group-open:rotate-45">+</span>
        </span>
      </summary>
      <div className="border-border border-t px-4 py-3">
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
 * grammar's name, so ```bash, ```sh and ```zsh all arrive as "shellscript".
 */
const LANGUAGE_LABELS: Record<string, string> = { shellscript: 'bash', docker: 'dockerfile' };

/** Lucide's copy and check icons, as markup: the bars are built outside React. */
const ICON_ATTRIBUTES =
  'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
const COPY_ICON = `<svg ${ICON_ATTRIBUTES}><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>`;
const COPIED_ICON = `<svg ${ICON_ATTRIBUTES}><path d="M20 6 9 17l-5-5"/></svg>`;

function languageLabel(language: string | undefined) {
  if (!language) return 'text';

  return LANGUAGE_LABELS[language] ?? language;
}

/**
 * Gives each code block a bar with its language and a copy button. The body is server
 * HTML, so this works on the DOM after it renders; a new post replaces the HTML and the
 * bars are added again.
 */
function useCodeBlocks(body: React.RefObject<HTMLDivElement | null>, html: string) {
  const t = useMessages();

  useEffect(() => {
    const root = body.current;
    if (!root) return;

    const timers: ReturnType<typeof setTimeout>[] = [];

    for (const pre of root.querySelectorAll<HTMLPreElement>('pre')) {
      if (pre.parentElement?.classList.contains('code-block')) continue;

      const wrapper = document.createElement('div');
      wrapper.className = 'code-block';
      pre.replaceWith(wrapper);

      const bar = document.createElement('div');
      bar.className = 'code-block-bar';

      const language = document.createElement('span');
      language.textContent = languageLabel(pre.dataset.language);

      // An icon button: its name is read out and shown on hover. Copying swaps the icon
      // for a tick and says "Copied" through a live region, then puts both back.
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', t.posts.copyCode);
      button.title = t.posts.copyCode;
      button.innerHTML = COPY_ICON;

      const status = document.createElement('span');
      status.className = 'sr-only';
      status.setAttribute('role', 'status');

      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(pre.textContent ?? '');
          button.innerHTML = COPIED_ICON;
          button.title = t.posts.codeCopied;
          button.dataset.copied = 'true';
          status.textContent = t.posts.codeCopied;
          timers.push(
            setTimeout(() => {
              button.innerHTML = COPY_ICON;
              button.title = t.posts.copyCode;
              delete button.dataset.copied;
              status.textContent = '';
            }, 2000),
          );
        } catch {
          // Clipboard unavailable: leave the button as it is.
        }
      });

      bar.append(language, button, status);
      wrapper.append(bar, pre);
    }

    return () => timers.forEach(clearTimeout);
  }, [body, html, t]);
}

/* -------------------------------------------------------------------------- */
/* Sidebar                                                                    */
/* -------------------------------------------------------------------------- */

/** One part of the sidebar, ruled off from the next. */
function SidebarSection({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-border border-b px-8 py-8 last:border-b-0">
      <h2 id={id} className="mb-4 text-sm font-medium">
        {title}
      </h2>
      {children}
    </section>
  );
}

function AuthorCard() {
  const t = useMessages();
  const routes = useRoutes();

  return (
    <Link href={routes.about().url} className={cn('group flex items-center gap-3', focusRing)}>
      <BrandMark className="size-10 text-sm" />
      <span className="flex min-w-0 flex-col">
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
      <p className="text-muted-foreground text-sm leading-relaxed text-pretty">{t.posts.subscribe.text}</p>
      <Button asChild className="mt-4 w-full">
        {/* Plain anchor: the feed is XML, not an Inertia page. */}
        <a href={routes.feed().url}>
          <Rss aria-hidden="true" />
          {t.posts.subscribe.action}
        </a>
      </Button>
    </>
  );
}

/**
 * Beside the text on wide screens: contents, progress, the author, sharing and the feed.
 * Pinned under the site header; scrolls on its own if it is taller than the window.
 */
function Sidebar({ post, article, url }: { post: Post; article: React.RefObject<HTMLElement | null>; url: string }) {
  const t = useMessages();
  const ids = useMemo(() => post.outline.map((heading) => heading.id), [post.outline]);
  const active = useActiveSection(ids, { lastAtBottom: false });
  const hasOutline = post.outline.length >= MIN_OUTLINE;

  return (
    <aside aria-label={t.posts.aboutPost} className="border-border hidden border-l lg:block">
      <div className="sticky top-16 max-h-[calc(100dvh-4rem)] [scrollbar-width:none] overflow-y-auto [&::-webkit-scrollbar]:hidden">
        {hasOutline && (
          <SidebarSection title={t.posts.onThisPage} id="sidebar-outline">
            <nav aria-labelledby="sidebar-outline">
              <OutlineLinks outline={post.outline} active={active} marker />
            </nav>
          </SidebarSection>
        )}

        <div className="border-border border-b px-8 py-8">
          <ReadingMeter target={article} minutes={post.readingMinutes} />
        </div>

        <SidebarSection title={t.posts.writtenBy} id="sidebar-author">
          <AuthorCard />
        </SidebarSection>

        <SidebarSection title={t.posts.share.title} id="sidebar-share">
          <ShareIcons title={post.title} url={url} />
        </SidebarSection>

        <SidebarSection title={t.posts.subscribe.title} id="sidebar-subscribe">
          <Subscribe />
        </SidebarSection>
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
      href={routes.post({ slug: post.slug, publicId: post.publicId }).url}
      className={cn(
        'group hover:bg-muted/30 flex h-full flex-col px-4 py-8 transition-colors md:px-8 lg:px-16 lg:py-10',
        'focus-visible:ring-ring outline-none focus-visible:ring-2 focus-visible:ring-inset',
      )}
    >
      <span className="text-muted-foreground font-mono text-xs">{label}</span>
      <span className="group-hover:text-primary mt-4 text-lg leading-snug font-medium tracking-tight text-balance transition-colors">
        {post.title}
      </span>
      {post.description && (
        <span className="text-muted-foreground mt-2 line-clamp-2 text-[0.9375rem] leading-relaxed text-pretty">
          {post.description}
        </span>
      )}
      <span className="text-muted-foreground mt-4 text-sm tabular-nums">
        <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt, locale)}</time> ·{' '}
        {t.common.minutesRead(post.readingMinutes)}
      </span>
      <span className="mt-auto inline-flex items-center gap-1 pt-6 text-sm font-medium">
        {t.posts.readPost}
        <ChevronRight
          className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5"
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
    <nav aria-labelledby="more-posts-title" className="border-border border-t">
      <div className={cn('flex flex-wrap items-end justify-between gap-4 py-12 lg:py-16', GUTTER)}>
        <h2 id="more-posts-title" className="text-2xl font-medium tracking-[-0.02em]">
          {t.posts.morePosts}
        </h2>
        <Link
          href={routes.posts().url}
          className={cn(
            'group hover:text-primary inline-flex items-center gap-1.5 text-sm font-medium transition-colors',
            focusRing,
          )}
        >
          {t.common.allPosts}
          <ArrowRight
            className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>

      {posts.length > 0 && (
        <ul className="border-border divide-border grid border-t max-sm:divide-y sm:grid-cols-2 sm:divide-x">
          {posts.map(({ post, label }) => (
            <li key={post.publicId}>
              <PostCard post={post} label={label} />
            </li>
          ))}
        </ul>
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

  useCodeBlocks(body, post.html);
  useReadTracker(article, post.publicId, post.readingMinutes);

  return (
    <>
      <Metadata
        title={post.title}
        description={post.description}
        type="article"
        pageType="BlogPosting"
        article={{ publishedAt: post.publishedAt, updatedAt: post.updatedAt, image: post.image }}
        image={{ url: post.image, alt: post.title }}
      />

      <ReadingProgress target={article} />

      <Frame>
        <article ref={article} aria-labelledby="post-title">
          <PostHeader post={post} commentCount={commentCount} />

          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
            <div className={cn('min-w-0 py-12 lg:py-16', GUTTER)}>
              {hasOutline && <OutlineDisclosure outline={post.outline} />}

              <div
                ref={body}
                className="post-body max-w-[44rem]"
                // Rendered on the server from Markdown that only admins can write.
                dangerouslySetInnerHTML={{ __html: post.html }}
              />

              {/* On wide screens the sidebar carries these. */}
              <footer className="border-border mt-16 flex max-w-[44rem] flex-col gap-8 border-t pt-8 lg:hidden">
                <ShareBar title={post.title} url={url} />
                <div className="flex flex-col gap-4">
                  <AuthorCard />
                  <p className="text-muted-foreground text-sm leading-relaxed text-pretty">{t.profile.lead}</p>
                </div>
              </footer>
            </div>

            <Sidebar post={post} article={article} url={url} />
          </div>
        </article>

        <div className={cn('border-border border-t py-12 lg:py-16', GUTTER)}>
          <div className="max-w-[44rem]">
            <Comments comments={comments} post={post} />
          </div>
        </div>

        <MorePosts newer={newer} older={older} />
      </Frame>
    </>
  );
}
