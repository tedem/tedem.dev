import { cell, Cells, HomeSection } from '@/components/site/home/section';
import { Button } from '@/ui/button';
import { formatPostDate, useLocale, useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import type { PostSummary } from '@/types';
import { Link } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

function AllPostsButton() {
  const t = useMessages();
  const routes = useRoutes();

  return (
    <Button variant="outline" asChild>
      <Link href={routes.posts().url}>
        {t.common.allPosts}
        <ArrowRight data-icon="inline-end" aria-hidden="true" />
      </Link>
    </Button>
  );
}

function PostCell({ post }: { post: PostSummary }) {
  const locale = useLocale();
  const t = useMessages();
  const routes = useRoutes();

  return (
    <li className="flex">
      <Link
        prefetch
        href={routes.post({ slug: post.slug, publicId: post.publicId }).url}
        className={cn(
          cell,
          'group hover:bg-card focus-visible:ring-ring flex w-full flex-col gap-4 transition-[background-color,translate,box-shadow] outline-none focus-visible:ring-2 motion-safe:hover:-translate-y-0.5',
        )}
      >
        <span className="text-muted-foreground flex items-center justify-between gap-4 text-xs font-medium tabular-nums">
          <time dateTime={post.publishedAt} className="glass text-foreground rounded-full px-2.5 py-1">
            {formatPostDate(post.publishedAt, locale)}
          </time>
          <span>
            {t.common.minutes(post.readingMinutes)}
            <span className="sr-only"> {t.common.read}</span>
          </span>
        </span>
        <span className="mt-6 text-xl/[1.3] font-medium tracking-[-0.025em] text-balance">{post.title}</span>
        <span className="text-muted-foreground line-clamp-3 text-sm/6 text-pretty">{post.description}</span>
        <span
          aria-hidden="true"
          className="glass group-hover:bg-foreground group-hover:text-background text-subtle mt-auto flex size-8 items-center justify-center self-end rounded-full transition-colors"
        >
          <ArrowUpRight className="size-4" />
        </span>
      </Link>
    </li>
  );
}

/** The newest posts (HomeController sends up to three), or the empty state. */
export default function Posts({ latest }: { latest: readonly PostSummary[] }) {
  const t = useMessages();

  return (
    <HomeSection
      id="posts"
      eyebrow={t.nav.posts}
      title={t.posts.title}
      description={t.posts.description}
      action={latest.length > 0 && <AllPostsButton />}
    >
      {latest.length > 0 ? (
        <Cells as="ol" columns={3}>
          {latest.map((post) => (
            <PostCell key={post.publicId} post={post} />
          ))}
          {/* Fills the row when there are fewer than three posts, so no rule is left open. */}
          {latest.length < 3 && (
            <li aria-hidden="true" className="max-md:hidden" style={{ gridColumn: `span ${3 - latest.length}` }} />
          )}
        </Cells>
      ) : (
        <Cells columns={2}>
          <p className={cn(cell, 'text-pretty')}>
            {t.posts.emptyTitle} <span className="text-muted-foreground">{t.posts.emptyDetail}</span>
          </p>
          <div className={cn(cell, 'flex items-center md:justify-end')}>
            <AllPostsButton />
          </div>
        </Cells>
      )}
    </HomeSection>
  );
}
