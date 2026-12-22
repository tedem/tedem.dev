import { GUTTER } from '@/components/site/container';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

/**
 * A list that is one card with a row per item on a phone, where a stack of tall cards takes
 * too long to scroll past, and a grid of cards from md. `className` sets the most columns
 * from md (--columns); there are fewer when enlarged text would leave a card under 14rem. Spaced
 * like Cells, so the two can follow one another.
 */
export function Group({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div data-cells="" className={cn(GUTTER, '[[data-cells]~&]:mt-3 md:[[data-cells]~&]:mt-4')}>
      <ul
        role="list"
        className={cn(
          'max-md:card grid grid-cols-[minmax(0,1fr)] max-md:overflow-hidden md:grid-cols-[repeat(auto-fit,minmax(min(100%,max(14rem,calc((100%-(var(--columns)-1)*1rem)/var(--columns)-0.5px))),1fr))] md:gap-4',
          className,
        )}
      >
        {children}
      </ul>
    </div>
  );
}

/**
 * An item of a Group. On a phone a line over it, but for the first, starts where the text
 * does: after the gutter, a 40 px mark and the gap (see `groupRow`). A container, so that text
 * enlarged on a narrow phone can move under the mark (`@max-3xs`), not be squeezed beside it.
 */
export const groupItem =
  '@container relative isolate min-w-0 md:card md:overflow-hidden max-md:not-first:before:absolute max-md:not-first:before:top-0 max-md:not-first:before:right-0 max-md:not-first:before:left-[calc(var(--spacing-gutter)+3.375rem)] max-md:not-first:before:h-px max-md:not-first:before:bg-border';

/** What is in an item: a row on a phone (mark, text, and an arrow if any), a card's room from md. */
export const groupRow =
  'grid w-full grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-3.5 px-gutter py-4 md:gap-4 md:p-8 xl:p-9';
