import FilterTabs from '@/components/admin/filter-tabs';
import AdminPage from '@/components/admin/page';
import PostStatusBadge from '@/components/admin/post-status-badge';
import { Button } from '@/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/ui/table';
import { type Locale, LOCALES } from '@/i18n';
import { cn } from '@/lib/utils';
import { create, edit, index } from '@/routes/admin/posts';
import type { AdminPostRow, PostFilter } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Plus } from 'lucide-react';

/*
 * Every post, newest change first. Tabs narrow the list to one status and links on the
 * right to one language; both live in the URL (?status=&locale=), so a filtered list can be
 * reloaded and reached with "Back". The list measures its own room, not the screen's: The
 * sidebar takes some of it. Where the table doesn't fit, each post is one stacked row, and
 * in between the table leaves out "Updated", so nothing is cut or scrolled sideways.
 */

type PostsPageProps = {
  posts: AdminPostRow[];
  filter: { status: PostFilter; locale: Locale | null };
  counts: Record<PostFilter, number>;
};

const STATUSES: { value: PostFilter; label: string; empty: string }[] = [
  { value: 'all', label: 'All', empty: 'No posts yet.' },
  { value: 'draft', label: 'Drafts', empty: 'No drafts.' },
  { value: 'scheduled', label: 'Scheduled', empty: 'Nothing scheduled.' },
  { value: 'published', label: 'Published', empty: 'Nothing published yet.' },
];

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long', year: 'numeric' });

const formatDate = (iso: string | null) => (iso ? DATE_FORMAT.format(new Date(iso)) : '—');

/** The list's URL for a status and a language; defaults are left out. */
function listUrl(status: PostFilter, locale: Locale | null) {
  const query: Record<string, string> = {};
  if (status !== 'all') query.status = status;
  if (locale) query.locale = locale;

  return index({ query }).url;
}

/** "All languages · Türkçe · English": which language's posts the list shows. */
function LanguageFilter({ filter }: { filter: PostsPageProps['filter'] }) {
  const options: { value: Locale | null; label: string }[] = [
    { value: null, label: 'All languages' },
    ...(Object.keys(LOCALES) as Locale[]).map((value) => ({ value, label: LOCALES[value].label })),
  ];

  return (
    <nav
      aria-label="Filter posts by language"
      className="glass flex max-w-full items-center gap-0.5 rounded-full p-1 @max-[16rem]:flex-wrap @max-[16rem]:rounded-xl"
    >
      {options.map(({ value, label }) => {
        const active = value === filter.locale;

        return (
          <Link
            key={value ?? 'all'}
            href={listUrl(filter.status, value)}
            preserveScroll
            aria-current={active ? 'page' : undefined}
            className={cn(
              'focus-visible:ring-ring flex h-9 items-center rounded-full px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 lg:px-4',
              active
                ? 'bg-foreground/10 text-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-foreground/5',
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function PostsIndex({ posts, filter, counts }: PostsPageProps) {
  const empty = STATUSES.find(({ value }) => value === filter.status)?.empty ?? 'No posts.';

  return (
    <>
      <Head title="Posts" />

      <AdminPage
        title="Posts"
        description="Write in Markdown; publish now or later, or keep it as a draft."
        actions={
          <Button asChild>
            <Link href={create()}>
              <Plus data-icon="inline-start" aria-hidden="true" />
              New post
            </Link>
          </Button>
        }
      >
        <div>
          <FilterTabs
            label="Filter posts by status"
            tabs={STATUSES.map(({ value, label }) => ({
              key: value,
              label,
              count: counts[value],
              href: listUrl(value, filter.locale),
              active: value === filter.status,
            }))}
            aside={<LanguageFilter filter={filter} />}
          />

          {posts.length === 0 ? (
            <div className="border-border text-muted-foreground p-gutter rounded-2xl border border-dashed text-center text-sm md:p-8">
              {filter.locale ? `${empty.slice(0, -1)} in ${LOCALES[filter.locale].label}.` : empty}
            </div>
          ) : (
            <div className="@container">
              {/* Narrow: one stacked row per post, title first, the details on one line under it. */}
              <ul className="card divide-border divide-y overflow-hidden @2xl:hidden">
                {posts.map((post) => (
                  <li key={post.id} className="px-gutter flex flex-col gap-2 py-4">
                    <Link href={edit(post.id)} className="link-slide self-start font-medium">
                      {post.title}
                    </Link>
                    <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm tabular-nums">
                      <PostStatusBadge status={post.status} />
                      <span>{LOCALES[post.locale].label}</span>
                      {post.publishedAt && <span>{formatDate(post.publishedAt)}</span>}
                    </div>
                  </li>
                ))}
              </ul>

              <div className="card hidden overflow-hidden @2xl:block">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead className="first:pl-6">Title</TableHead>
                      <TableHead>Language</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="@max-4xl:pr-6">Publish date</TableHead>
                      <TableHead className="last:pr-6 @max-4xl:hidden">Updated</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {posts.map((post) => (
                      <TableRow key={post.id}>
                        {/* max-w-0 with w-full: takes what the other columns leave, however long the title. */}
                        <TableCell className="w-full max-w-0 whitespace-normal first:pl-6">
                          <Link href={edit(post.id)} className="link-slide font-medium">
                            {post.title}
                          </Link>
                          <div className="text-muted-foreground mt-1 truncate font-mono text-xs" title={post.path}>
                            {post.path}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{LOCALES[post.locale].label}</TableCell>
                        <TableCell>
                          <PostStatusBadge status={post.status} />
                        </TableCell>
                        <TableCell className="text-muted-foreground tabular-nums @max-4xl:pr-6">
                          {formatDate(post.publishedAt)}
                        </TableCell>
                        <TableCell className="text-muted-foreground tabular-nums last:pr-6 @max-4xl:hidden">
                          {formatDate(post.updatedAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>
      </AdminPage>
    </>
  );
}

PostsIndex.layout = {
  breadcrumbs: [{ title: 'Posts', href: index() }],
};
