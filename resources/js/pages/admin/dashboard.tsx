import Heading from '@/components/admin/heading';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes/admin';
import { edit as editAppearance } from '@/routes/admin/appearance';
import { index as commentsIndex } from '@/routes/admin/comments';
import { create as createPost, index as postsIndex } from '@/routes/admin/posts';
import { edit as editProfile } from '@/routes/admin/profile';
import { edit as editSecurity } from '@/routes/admin/security';
import type { InertiaLinkProps } from '@inertiajs/react';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Eye, FilePen, FileText, KeyRound, MessageSquare, Palette, Plus, UserRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type Overview = {
  published: number;
  scheduled: number;
  drafts: number;
  pendingComments: number;
  reads: number;
  topPosts: { id: number; title: string; url: string; reads: number }[];
};

/** Account pages, for every signed-in user. */
const SHORTCUTS = [
  { title: 'Profile', description: 'Name and email address', href: editProfile(), icon: UserRound },
  { title: 'Security', description: 'Password, two-factor and passkeys', href: editSecurity(), icon: KeyRound },
  { title: 'Appearance', description: 'Light, dark or system theme', href: editAppearance(), icon: Palette },
] as const;

const number = new Intl.NumberFormat('en');

const card = 'border-sidebar-border/70 dark:border-sidebar-border rounded-xl border';

const cardLink = 'hover:bg-muted/50 focus-visible:ring-ring transition-colors outline-none focus-visible:ring-2';

function Stat({
  label,
  value,
  hint,
  href,
  icon: Icon,
  attention = false,
}: {
  label: string;
  value: number;
  hint: string;
  href?: InertiaLinkProps['href'];
  icon: LucideIcon;
  /** Marks a number that asks for action, such as comments waiting for approval. */
  attention?: boolean;
}) {
  const body = (
    <>
      <span className="text-muted-foreground flex items-center justify-between text-sm">
        {label}
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="flex items-center gap-2 text-3xl font-semibold tracking-tight tabular-nums">
        {number.format(value)}
        {attention && <span className="size-2 rounded-full bg-amber-500" aria-hidden="true" />}
      </span>
      <span className="text-muted-foreground text-xs">{hint}</span>
    </>
  );

  const className = cn(card, 'flex h-full flex-col gap-2 p-5');

  return (
    <li>
      {href ? (
        <Link href={href} className={cn(className, cardLink)}>
          {body}
        </Link>
      ) : (
        <div className={className}>{body}</div>
      )}
    </li>
  );
}

function Overview({ overview }: { overview: Overview }) {
  const { pendingComments, published, scheduled, drafts, reads, topPosts } = overview;

  return (
    <>
      <section aria-labelledby="overview-title" className="space-y-4">
        <h2 id="overview-title" className="sr-only">
          Overview
        </h2>

        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat
            label="Pending comments"
            value={pendingComments}
            hint={pendingComments > 0 ? 'Waiting for your approval' : 'All caught up'}
            href={commentsIndex({ query: { status: 'pending' } })}
            icon={MessageSquare}
            attention={pendingComments > 0}
          />
          <Stat
            label="Published posts"
            value={published}
            hint={scheduled > 0 ? `${scheduled} more scheduled` : 'Live on the site'}
            href={postsIndex()}
            icon={FileText}
          />
          <Stat label="Drafts" value={drafts} hint="Not published yet" href={postsIndex()} icon={FilePen} />
          <Stat label="Reads" value={reads} hint="Across all posts, once a day per reader" icon={Eye} />
        </ul>
      </section>

      <section aria-labelledby="top-posts-title" className={cn(card, 'p-5')}>
        <h2 id="top-posts-title" className="mb-3 font-medium">
          Most read
        </h2>

        {topPosts.length === 0 ? (
          <p className="text-muted-foreground text-sm">No reads yet. Posts show up here once people read them.</p>
        ) : (
          <ol className="divide-border -mx-2 divide-y">
            {topPosts.map((post) => (
              <li key={post.id}>
                <a
                  href={post.url}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(cardLink, 'group flex items-center gap-3 rounded-md px-2 py-2.5 text-sm')}
                >
                  <span className="min-w-0 flex-1 truncate">{post.title}</span>
                  <span className="text-muted-foreground shrink-0 tabular-nums">
                    {number.format(post.reads)} {post.reads === 1 ? 'read' : 'reads'}
                  </span>
                  <ArrowUpRight
                    className="text-muted-foreground group-hover:text-foreground size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

export default function Dashboard({ overview }: { overview: Overview | null }) {
  const { auth } = usePage().props;

  return (
    <>
      <Head title="Dashboard" />

      <div className="flex flex-1 flex-col gap-8 p-4">
        <h1 className="sr-only">Dashboard</h1>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <Heading
            className="mb-0"
            title={`Welcome back, ${auth.user.name}`}
            description={overview ? 'What needs you, and how the posts are doing.' : 'Manage your account settings.'}
          />

          {overview && (
            <Button asChild>
              <Link href={createPost()}>
                <Plus aria-hidden="true" />
                New post
              </Link>
            </Button>
          )}
        </div>

        {overview && <Overview overview={overview} />}

        <section aria-labelledby="account-title">
          <h2 id="account-title" className="text-muted-foreground mb-3 text-sm font-medium">
            Account
          </h2>

          <ul className="grid gap-4 md:grid-cols-3">
            {SHORTCUTS.map(({ title, description, href, icon: Icon }) => (
              <li key={title}>
                <Link href={href} className={cn(card, cardLink, 'flex h-full flex-col gap-3 p-5')}>
                  <Icon className="text-muted-foreground size-5" aria-hidden="true" />
                  <span className="font-medium">{title}</span>
                  <span className="text-muted-foreground text-sm">{description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

Dashboard.layout = {
  breadcrumbs: [
    {
      title: 'Dashboard',
      href: dashboard(),
    },
  ],
};
