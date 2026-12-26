import { readingProgress } from '@/components/site/post-insights';
import { useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import { whenEntryGone } from '@/lib/window-entry';
import type { Post, PostHeading } from '@/types';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/ui/sheet';
import { ChevronDown } from 'lucide-react';
import { useRef, useState } from 'react';

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** Minutes left in the post's text; all of them for a text too short to have progress. */
function minutesLeft(total: number) {
  const text = document.querySelector<HTMLElement>('.post-body');
  const progress = (text && readingProgress(text)) ?? 0;

  return Math.max(1, Math.ceil(total * (1 - progress)));
}

/** Goes to a section as a followed link would: its address, the scroll, and the focus for what comes next. */
function goTo(id: string) {
  const heading = document.getElementById(id);
  if (!heading) return;

  window.location.hash = id;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true });
  // Also when the address already ends in this section, which scrolls nowhere by itself.
  heading.scrollIntoView();
}

/**
 * A post's contents at hand while it's read, below lg: in the header's capsule, the name of
 * the section being read (the post's title before the first one). It opens the contents in a
 * sheet from the bottom; choosing a section closes it and goes there. Out of reach and
 * out of sight until `reading`.
 */
export function PostContents({
  post,
  section,
  reading,
}: {
  post: Post;
  section: PostHeading | null;
  reading: boolean;
}) {
  const t = useMessages();
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState(post.readingMinutes);
  const chosen = useRef<string | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const name = section?.text ?? post.title;

  return (
    <Sheet
      backCloses
      open={open}
      onOpenChange={(next) => {
        if (next) setLeft(minutesLeft(post.readingMinutes));
        setOpen(next);
      }}
    >
      <SheetTrigger
        aria-label={t.posts.openContents(name)}
        className={cn(
          'hover:bg-foreground/5 active:bg-foreground/10 touch-hit relative -ml-[calc(var(--spacing-gutter)/2)] flex h-9 max-w-full min-w-0 items-center gap-2 rounded-full px-[calc(var(--spacing-gutter)/2)] [font-size:min(0.875rem,5.5vw)] leading-5 font-semibold tracking-[-0.01em] transition-[opacity,translate,visibility,background-color] duration-300 ease-out motion-reduce:transition-none',
          !reading && 'invisible absolute translate-y-2 opacity-0',
          focusRing,
        )}
      >
        {/* A new name rises into place; keyed, so each change plays it. */}
        <span
          key={name}
          className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1.5 truncate duration-300"
        >
          {name}
        </span>
        <ChevronDown
          className="text-muted-foreground size-[min(1rem,5vw)] shrink-0 transition-transform in-data-[state=open]:rotate-180"
          aria-hidden="true"
        />
      </SheetTrigger>

      <SheetContent
        side="bottom"
        closeLabel={t.common.close}
        onOpenAutoFocus={(event) => {
          // Straight to where the reader is, also with the keyboard.
          event.preventDefault();
          const links = list.current?.querySelectorAll('a');
          const current = list.current?.querySelector<HTMLElement>('[aria-current]') ?? links?.[0];
          current?.focus({ preventScroll: true });
          current?.scrollIntoView({ block: 'center', behavior: 'instant' });
        }}
        onCloseAutoFocus={(event) => {
          // Closed without a choice, the focus goes back to the button (Radix does it).
          if (!chosen.current) return;
          event.preventDefault();
          const id = chosen.current;
          chosen.current = null;
          // The section's address is an entry of its own, which the step over the sheet's must not take.
          whenEntryGone(() => goTo(id));
        }}
        className="border-foreground/10 data-[side=bottom]:data-open:slide-in-from-bottom data-[side=bottom]:data-closed:slide-out-to-bottom motion-reduce:data-[side=bottom]:data-open:slide-in-from-bottom-0 motion-reduce:data-[side=bottom]:data-closed:slide-out-to-bottom-0 mx-auto max-h-[min(36rem,80dvh)] max-w-lg gap-0 overflow-hidden rounded-2xl border data-open:duration-400 data-open:ease-[cubic-bezier(0.32,0.72,0,1)] data-[side=bottom]:inset-x-2 data-[side=bottom]:bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] [&_[data-slot=button]]:size-11 [&_[data-slot=button]]:rounded-full [&>[data-slot=sheet-close]]:top-2 [&>[data-slot=sheet-close]]:right-2"
      >
        <div className="flex flex-col gap-2 py-4 pr-16 pl-6">
          <SheetTitle className="text-base/6 font-semibold tracking-[-0.02em]">{t.posts.onThisPage}</SheetTitle>
          <SheetDescription className="tabular-nums">{t.posts.tab.left(left)}</SheetDescription>
        </div>

        <ol ref={list} className="min-h-0 overflow-y-auto overscroll-contain px-2 pb-2">
          {post.outline.map((heading) => {
            const current = heading.id === section?.id;

            return (
              <li key={heading.id}>
                <a
                  href={`#${heading.id}`}
                  aria-current={current ? 'location' : undefined}
                  onClick={(event) => {
                    event.preventDefault();
                    chosen.current = heading.id;
                    setOpen(false);
                  }}
                  className={cn(
                    'flex min-h-11 items-center rounded-xl px-4 py-3 text-sm/5 font-medium tracking-[-0.01em] text-pretty transition-colors',
                    heading.level === 3 && 'pl-8',
                    current
                      ? 'bg-foreground/[0.07] text-foreground'
                      : 'text-muted-foreground hover:text-foreground active:bg-foreground/5',
                    focusRing,
                    'focus-visible:ring-offset-0 focus-visible:ring-inset',
                  )}
                >
                  {heading.text}
                </a>
              </li>
            );
          })}
        </ol>
      </SheetContent>
    </Sheet>
  );
}
