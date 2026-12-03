import { cell, Cells, HomeSection } from '@/components/site/home/section';
import { Button } from '@/components/ui/button';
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
    <li className="bg-background flex">
      <Link
        prefetch
        href={routes.post({ slug: post.slug, publicId: post.publicId }).url}
        className={cn(
          cell,
          'group hover:bg-card focus-visible:ring-ring flex w-full flex-col gap-4 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset',
        )}
      >
        <span className="text-muted-foreground flex items-center justify-between gap-4 text-xs font-medium tabular-nums">
          <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt, locale)}</time>
          <span>
            {t.common.minutes(post.readingMinutes)}
            <span className="sr-only"> {t.common.read}</span>
          </span>
        </span>
        <span className="mt-6 text-lg/[1.35] font-medium tracking-[-0.02em] text-balance">{post.title}</span>
        <span className="text-muted-foreground line-clamp-3 text-sm/6 text-pretty">{post.description}</span>
        <ArrowUpRight
          className="text-subtle group-hover:text-foreground mt-auto size-4 self-end transition-[color,translate] motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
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
            <li
              aria-hidden="true"
              className="bg-background max-md:hidden"
              style={{ gridColumn: `span ${3 - latest.length}` }}
            />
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
