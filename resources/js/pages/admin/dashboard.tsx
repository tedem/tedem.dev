import AdminPage from '@/components/admin/page';
import { Button } from '@/ui/button';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes/admin';
import { edit as editAppearance } from '@/routes/admin/appearance';
import { index as commentsIndex } from '@/routes/admin/comments';
import { create as createPost, index as postsIndex } from '@/routes/admin/posts';
import { index as questionsIndex } from '@/routes/admin/questions';
import { edit as editProfile } from '@/routes/admin/profile';
import { edit as editSecurity } from '@/routes/admin/security';
import type { InertiaLinkProps } from '@inertiajs/react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
  ArrowUpRight,
  Eye,
  FilePen,
  FileText,
  KeyRound,
  MessageCircleQuestion,
  MessageSquare,
  Palette,
  Plus,
  UserRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type Overview = {
  published: number;
  scheduled: number;
  drafts: number;
  pendingComments: number;
  pendingQuestions: number;
  reads: number;
  topPosts: { id: number; title: string; url: string; reads: number }[];
};

/** Account pages, for every signed-in user. */
const SHORTCUTS = [
  { title: 'Profile', description: 'Name and email address', href: editProfile(), icon: UserRound },
  {
    title: 'Security',
    description: 'Password, two-factor authentication, and passkeys',
    href: editSecurity(),
    icon: KeyRound,
  },
  { title: 'Appearance', description: 'Light, dark, or system theme', href: editAppearance(), icon: Palette },
] as const;

const number = new Intl.NumberFormat('en');

/** Cards on the canvas, apart, as on the public site. */
const cells = 'grid gap-3 md:gap-4';

const cardLink =
  'hover:bg-foreground/[0.03] focus-visible:ring-ring transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset';

const eyebrow = 'text-muted-foreground font-medium text-xs';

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
      <span className="flex items-center justify-between gap-4">
        <span className={eyebrow}>{label}</span>
        <Icon className="text-subtle size-4" aria-hidden="true" />
      </span>
      <span className="mt-6 flex items-center gap-2 text-[2rem] leading-none font-medium tracking-[-0.04em] tabular-nums">
        {number.format(value)}
        {attention && <span className="bg-brand size-2 rounded-full" aria-hidden="true" />}
      </span>
      <span className="text-muted-foreground text-sm">{hint}</span>
    </>
  );

  const className = 'card p-gutter flex h-full flex-col gap-2';

  return (
    <li className="flex flex-col">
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
  const { pendingComments, pendingQuestions, published, scheduled, drafts, reads, topPosts } = overview;

  return (
    <>
      <section aria-labelledby="overview-title">
        <h2 id="overview-title" className={cn(eyebrow, 'mb-4')}>
          Overview
        </h2>

        <ul className={cn(cells, 'sm:grid-cols-2 xl:grid-cols-5 sm:max-xl:[&>:last-child]:col-span-2')}>
          <Stat
            label="Pending comments"
            value={pendingComments}
            hint={pendingComments > 0 ? 'Waiting for your approval' : 'All caught up'}
            href={commentsIndex({ query: { status: 'pending' } })}
            icon={MessageSquare}
            attention={pendingComments > 0}
          />
          <Stat
            label="Pending questions"
            value={pendingQuestions}
            hint={pendingQuestions > 0 ? 'Waiting for an answer or its email' : 'All caught up'}
            href={questionsIndex({ query: { status: 'pending' } })}
            icon={MessageCircleQuestion}
            attention={pendingQuestions > 0}
          />
          <Stat
            label="Published posts"
            value={published}
            hint={scheduled > 0 ? `${scheduled} more scheduled` : 'Live on the site'}
            href={postsIndex({ query: { status: 'published' } })}
            icon={FileText}
          />
          <Stat
            label="Drafts"
            value={drafts}
            hint="Not published yet"
            href={postsIndex({ query: { status: 'draft' } })}
            icon={FilePen}
          />
          <Stat label="Reads" value={reads} hint="Across all posts, once a day per reader" icon={Eye} />
        </ul>
      </section>

      <section aria-labelledby="top-posts-title">
        <h2 id="top-posts-title" className={cn(eyebrow, 'mb-4')}>
          Most read
        </h2>

        <div className="card overflow-hidden">
          {topPosts.length === 0 ? (
            <p className="text-muted-foreground p-gutter text-sm">
              No reads yet. Posts show up here once people read them.
            </p>
          ) : (
            <ol className="divide-border divide-y">
              {topPosts.map((post) => (
                <li key={post.id}>
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(cardLink, 'group px-gutter flex items-center gap-4 py-4 text-sm')}
                  >
                    <span className="min-w-0 flex-1 truncate font-medium">{post.title}</span>
                    <span className="text-muted-foreground shrink-0 text-xs font-medium tabular-nums">
                      {number.format(post.reads)} {post.reads === 1 ? 'read' : 'reads'}
                    </span>
                    <ArrowUpRight
                      className="text-subtle group-hover:text-foreground size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </>
  );
}

export default function Dashboard({ overview }: { overview: Overview | null }) {
  const { auth } = usePage().props;

  return (
    <>
      <Head title="Dashboard" />

      <AdminPage
        title={`Welcome back, ${auth.user.name}`}
        description={overview ? 'What needs you, and how the posts are doing.' : 'Manage your account settings.'}
        actions={
          overview && (
            <Button asChild>
              <Link href={createPost()}>
                <Plus data-icon="inline-start" aria-hidden="true" />
                New post
              </Link>
            </Button>
          )
        }
      >
        {overview && <Overview overview={overview} />}

        <section aria-labelledby="account-title">
          <h2 id="account-title" className={cn(eyebrow, 'mb-4')}>
            Account
          </h2>

          <ul className={cn(cells, 'md:grid-cols-3')}>
            {SHORTCUTS.map(({ title, description, href, icon: Icon }) => (
              <li key={title} className="flex flex-col">
                <Link href={href} className={cn(cardLink, 'card p-gutter flex h-full flex-col gap-2')}>
                  <span
                    aria-hidden="true"
                    className="bg-foreground/[0.06] mb-6 flex size-10 items-center justify-center rounded-full"
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="text-sm font-medium">{title}</span>
                  <span className="text-muted-foreground text-sm">{description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </AdminPage>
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
