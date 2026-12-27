import { ToggleGroup, ToggleGroupItem } from '@/ui/toggle-group';
import { playSound } from '@/lib/sounds';
import { cell } from '@/components/site/cells';
import { GUTTER, PAGE_BOTTOM } from '@/components/site/container';
import Metadata from '@/components/site/metadata';
import PageIntro from '@/components/site/page-intro';
import { Button } from '@/ui/button';
import { formatPostDate, LOCALES, useLocale, useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import type { PostSummary } from '@/types';
import { Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Rss, Search, X } from 'lucide-react';
import { type MouseEvent, type ReactNode, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';

/*
 * /posts, laid out like laravel.com/blog without its cards: a large title, a row with the
 * order and the search, then every post as a one-line row, 10 to a page. Everything
 * is filtered in the browser: The list is small and already here.
 */

type Order = 'newest' | 'oldest';

/** Posts per page of the list. */
const PAGE_SIZE = 10;

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/** Lowercased and without accents, so "yazi" finds "yazı" and "cafe" finds "café". */
function normalize(text: string, locale: string) {
  return text
    .toLocaleLowerCase(locale)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ı/g, 'i');
}

/** The text with every match of the query wrapped in <mark>. */
function Highlight({ text, query }: { text: string; query: string }) {
  const locale = LOCALES[useLocale()].intl;

  if (!query) return <>{text}</>;

  // Normalizing keeps the length for these scripts, so indexes map back onto the original text.
  const haystack = normalize(text, locale);
  const needle = normalize(query, locale);
  if (haystack.length !== text.length) return <>{text}</>;

  const parts: ReactNode[] = [];
  let from = 0;
  let index = haystack.indexOf(needle);

  while (index !== -1 && needle) {
    parts.push(text.slice(from, index));
    parts.push(
      <mark key={index} className="text-foreground rounded-sm bg-yellow-300/40 px-0.5 dark:bg-yellow-400/25">
        {text.slice(index, index + needle.length)}
      </mark>,
    );
    from = index + needle.length;
    index = haystack.indexOf(needle, from);
  }
  parts.push(text.slice(from));

  return <>{parts}</>;
}

/* -------------------------------------------------------------------------- */
/* Toolbar                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * The row under the title: the order on the left (the category tabs of laravel.com/blog),
 * the search and the RSS link on the right. It's 44px tall; the current order is filled.
 */
function Toolbar({
  query,
  onQuery,
  order,
  onOrder,
  shown,
  total,
}: {
  query: string;
  onQuery: (query: string) => void;
  order: Order;
  onOrder: (order: Order) => void;
  shown: number;
  total: number;
}) {
  const t = useMessages();
  const routes = useRoutes();
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-x-8 gap-y-3', GUTTER)}>
      <ToggleGroup
        type="single"
        value={order}
        onValueChange={(value) => {
          if (!value) return;
          onOrder(value as Order);
          playSound('click');
        }}
        aria-label={t.posts.sort.label}
        className="glass h-11 gap-0.5 p-1"
      >
        {(['newest', 'oldest'] as const).map((value) => (
          <ToggleGroupItem
            key={value}
            value={value}
            className="text-muted-foreground data-[state=on]:bg-foreground/10 data-[state=on]:text-foreground px-[calc(var(--spacing-gutter)*2/3)] hover:bg-transparent"
          >
            {t.posts.sort[value]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="flex min-w-0 items-center gap-2 max-sm:w-full">
        {/* A capsule on a card of its own, ringed while it has focus, like a search field on Apple's platforms. */}
        <div className="card has-[input:focus-visible]:ring-ring flex h-11 min-w-0 items-center gap-2 rounded-full px-4 has-[input:focus-visible]:ring-2 max-sm:flex-1 sm:w-72">
          <Search className="text-subtle pointer-events-none size-4 shrink-0" aria-hidden="true" />
          <label htmlFor="posts-search" className="sr-only">
            {t.posts.search.label}
          </label>
          <input
            ref={input}
            id="posts-search"
            type="search"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') onQuery('');
            }}
            placeholder={t.posts.search.label}
            aria-describedby="posts-search-count"
            autoComplete="off"
            className="placeholder:text-muted-foreground pointer-coarse:field-text h-full w-full min-w-0 bg-transparent text-sm font-medium outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => {
                onQuery('');
                input.current?.focus();
              }}
              aria-label={t.posts.search.clear}
              className="text-subtle shrink-0 max-sm:size-8"
            >
              <X aria-hidden="true" />
            </Button>
          )}
          <span id="posts-search-count" role="status" className="sr-only">
            {query && t.posts.search.results(shown, total)}
          </span>
        </div>

        <a
          href={routes.feed().url}
          className={cn(
            'glass text-muted-foreground hover:text-foreground active:text-foreground active:bg-foreground/10 flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors',
            focusRing,
          )}
        >
          <Rss className="size-4" aria-hidden="true" />
          RSS
        </a>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* List                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * One post as a row, as on laravel.com/blog: date, title, reads, reading time, and a
 * chevron, on one line from lg (stacked below it, as a tablet has no room for the title
 * there). Rows are ruled inside the gutter.
 */
function PostRow({ post, query }: { post: PostSummary; query: string }) {
  const t = useMessages();
  const locale = useLocale();
  const routes = useRoutes();
  const minutes = t.common.minutes(post.readingMinutes);
  const reads =
    post.reads > 0 ? t.posts.reads(post.reads, new Intl.NumberFormat(LOCALES[locale].intl).format(post.reads)) : '';

  const detail = 'text-muted-foreground text-sm/5 tracking-[-0.02em] tabular-nums';

  return (
    <li className="border-border border-b last:border-b-0">
      <Link
        prefetch
        href={routes.post({ slug: post.slug, publicId: post.publicId }).url}
        className={cn(
          'group hover:bg-foreground/[0.03] active:bg-foreground/[0.07] px-gutter grid grid-cols-1 gap-x-8 gap-y-1 py-4 transition-colors md:px-8 lg:grid-cols-[9rem_minmax(0,1fr)_8rem_4rem_1rem] lg:items-center',
          focusRing,
          'focus-visible:ring-offset-0 focus-visible:ring-inset',
        )}
      >
        <span className={detail}>
          <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt, locale)}</time>
          <span className="lg:hidden">
            {' '}
            · {minutes}
            {reads && ` · ${reads}`}
          </span>
        </span>
        <span className="text-base/6 font-medium tracking-[-0.025em]">
          <span className="link-slide">
            <Highlight text={post.title} query={query} />
          </span>
        </span>
        <span className={cn(detail, 'truncate max-lg:hidden')}>{reads}</span>
        <span className={cn(detail, 'whitespace-nowrap max-lg:hidden')}>{minutes}</span>
        <ChevronRight
          className="text-subtle group-hover:text-foreground size-4 justify-self-end transition-[color,translate] motion-safe:group-hover:translate-x-px max-lg:hidden"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}

/**
 * Under the list, as on laravel.com/blog: which posts are showing out of how many, and
 * the pages. Previous and next are always there, disabled at either end.
 */
function Pagination({
  page,
  pages,
  from,
  to,
  total,
  href,
  onPage,
}: {
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
  /** The address of a page of the list, for search engines and new tabs; a plain click stays here. */
  href: (page: number) => string;
  onPage: (page: number) => void;
}) {
  const t = useMessages();

  const link = (target: number) => ({
    href: href(target),
    onClick: (event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      onPage(target);
    },
  });

  const previous = (
    <>
      <ChevronLeft data-icon="inline-start" aria-hidden="true" />
      {t.posts.pagination.previous}
    </>
  );
  const next = (
    <>
      {t.posts.pagination.next}
      <ChevronRight data-icon="inline-end" aria-hidden="true" />
    </>
  );

  return (
    <nav
      aria-label={t.posts.pagination.label}
      className="border-border px-gutter flex min-h-14 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t py-2 md:px-8"
    >
      <p className="text-muted-foreground text-sm/5 tabular-nums">
        <span className="text-foreground font-medium">
          {from}-{to}
        </span>{' '}
        {t.posts.pagination.of} {total}
      </p>

      <div className="flex flex-wrap items-center gap-1">
        <Button variant="ghost" size="sm" disabled={page === 1} asChild={page > 1}>
          {page > 1 ? <a {...link(page - 1)}>{previous}</a> : previous}
        </Button>
        <ol className="flex items-center gap-1">
          {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
            <li key={number}>
              <Button asChild variant={number === page ? 'outline' : 'ghost'} size="icon-sm" className="tabular-nums">
                <a
                  {...link(number)}
                  aria-current={number === page ? 'page' : undefined}
                  aria-label={t.posts.pagination.page(number)}
                >
                  {number}
                </a>
              </Button>
            </li>
          ))}
        </ol>
        <Button variant="ghost" size="sm" disabled={page === pages} asChild={page < pages}>
          {page < pages ? <a {...link(page + 1)}>{next}</a> : next}
        </Button>
      </div>
    </nav>
  );
}

function NoResults({ query, onClear }: { query: string; onClear: () => void }) {
  const t = useMessages();

  return (
    <div className={cn(cell, 'flex flex-col items-start')}>
      <p className="max-w-full font-medium text-balance wrap-anywhere">{t.posts.search.emptyTitle(query)}</p>
      <p className="text-muted-foreground mt-2 text-sm">{t.posts.search.emptyText}</p>
      <Button variant="outline" className="mt-6" onClick={onClear}>
        <X data-icon="inline-start" aria-hidden="true" />
        {t.posts.search.clear}
      </Button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Empty                                                                      */
/* -------------------------------------------------------------------------- */

function EmptyState() {
  const t = useMessages();
  const routes = useRoutes();

  return (
    <section className={cn(PAGE_BOTTOM, GUTTER)}>
      <div className={cell}>
        <p className="text-xl font-medium tracking-[-0.02em]">{t.posts.emptyTitle}</p>
        <p className="text-muted-foreground mt-2 max-w-sm text-sm/6 text-pretty">{t.posts.emptyDetail}</p>

        <div className="mt-6 flex flex-wrap gap-2">
          <Button variant="outline" size="lg" asChild>
            <Link href={routes.home().url}>
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />
              {t.common.backHome}
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link href={routes.about().url}>
              {t.common.readAboutMe}
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

type ListState = { query: string; order: Order; page: number };

/** The list's state from a URL's query string; anything unknown falls back to the default. */
function readListState(url: string): ListState {
  const params = new URLSearchParams(url.split('?')[1]?.split('#')[0] ?? '');
  const page = Number(params.get('page'));

  return {
    query: params.get('q') ?? '',
    order: params.get('sort') === 'oldest' ? 'oldest' : 'newest',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** The path with only the parts of the state that differ from the default. */
function listUrl(path: string, { query, order, page }: ListState) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (order === 'oldest') params.set('sort', order);
  if (page > 1) params.set('page', String(page));
  const search = params.toString();

  return search ? `${path}?${search}` : path;
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function PostsPage({ posts }: { posts: PostSummary[] }) {
  const t = useMessages();
  const locale = LOCALES[useLocale()].intl;
  // The search, the order, and the page live in the address too (?q=&sort=oldest&page=2), so
  // coming back from a post, reloading, or sharing the link lands on the same list.
  const { url } = usePage();
  const [initial] = useState(() => readListState(url));
  const [query, setQueryState] = useState(initial.query);
  const [order, setOrderState] = useState<Order>(initial.order);
  // Typing stays responsive; the list catches up a frame later.
  const deferredQuery = useDeferredValue(query.trim());
  const searching = deferredQuery !== '';

  const results = useMemo(() => {
    const sorted = order === 'newest' ? posts : [...posts].reverse();
    if (!searching) return sorted;
    const needle = normalize(deferredQuery, locale);
    return sorted.filter((post) => normalize(`${post.title} ${post.description}`, locale).includes(needle));
  }, [posts, order, searching, deferredQuery, locale]);

  // Ten to a page, as on laravel.com/blog; a new search or order starts again at page 1.
  const [page, setPage] = useState(initial.page);
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = results.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const list = useRef<HTMLElement>(null);

  const setQuery = (next: string) => {
    setQueryState(next);
    setPage(1);
  };
  const setOrder = (next: Order) => {
    setOrderState(next);
    setPage(1);
  };

  // Replaces the history entry rather than adding one, so "Back" still leaves the page.
  useEffect(() => {
    const next = listUrl(window.location.pathname, { query: deferredQuery, order, page: current });
    if (next !== window.location.pathname + window.location.search) {
      router.replace({ url: next + window.location.hash, preserveScroll: true, preserveState: true });
    }
  }, [deferredQuery, order, current]);

  // A page of the plain list is a page of its own; a search or the other order is only a view of it.
  const ownPage = searching || order !== 'newest' ? 1 : current;

  const goTo = (next: number) => {
    setPage(next);
    list.current?.scrollIntoView({ block: 'start' });
  };

  return (
    <>
      <Metadata
        title={ownPage > 1 ? `${t.nav.posts} · ${t.posts.pagination.page(ownPage)}` : t.nav.posts}
        page={ownPage}
        description={t.posts.description}
        pageType="CollectionPage"
      />

      <PageIntro title={t.posts.title} lead={t.posts.description} />

      {posts.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <Toolbar
            query={query}
            onQuery={setQuery}
            order={order}
            onOrder={setOrder}
            shown={results.length}
            total={posts.length}
          />

          <section ref={list} aria-labelledby="posts-list-title" className={cn('scroll-mt-24 pt-6', PAGE_BOTTOM)}>
            <h2 id="posts-list-title" className="sr-only">
              {t.posts.listTitle}
            </h2>
            {results.length > 0 ? (
              <>
                <div className={GUTTER}>
                  <div className="card overflow-hidden">
                    <ol role="list">
                      {shown.map((post) => (
                        <PostRow key={post.publicId} post={post} query={deferredQuery} />
                      ))}
                    </ol>
                    <Pagination
                      page={current}
                      pages={pages}
                      from={(current - 1) * PAGE_SIZE + 1}
                      to={(current - 1) * PAGE_SIZE + shown.length}
                      total={results.length}
                      href={(number) => listUrl(url.split(/[?#]/)[0], { query: deferredQuery, order, page: number })}
                      onPage={goTo}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className={GUTTER}>
                <NoResults query={deferredQuery} onClear={() => setQuery('')} />
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
