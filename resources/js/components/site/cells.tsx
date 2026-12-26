import { GUTTER } from '@/components/site/container';
import { cn } from '@/lib/utils';
import type { CSSProperties, ReactNode } from 'react';

/**
 * Cells as cards on the canvas, a small gap between them and the site gutter around, so a
 * row's first card lines up with the text above. Rows of cells that follow one another
 * keep the same gap between them. `columns` is the count from `from` up (md by default);
 * below that the cells stack.
 */
export function Cells({
  columns,
  from = 'md',
  as: Tag = 'div',
  className,
  children,
}: {
  columns: number;
  from?: 'sm' | 'md' | 'lg';
  as?: 'div' | 'ul' | 'ol' | 'dl';
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      data-cells=""
      role={Tag === 'ul' || Tag === 'ol' ? 'list' : undefined}
      style={{ '--columns': columns } as CSSProperties}
      className={cn(
        'grid grid-cols-1 gap-3 md:gap-4',
        GUTTER,
        // A grid after another in the same section keeps the gap between cards as the gap between rows.
        '[[data-cells]~&]:mt-3 md:[[data-cells]~&]:mt-4',
        from === 'sm' && 'sm:grid-cols-[repeat(var(--columns),minmax(0,1fr))]',
        from === 'md' && 'md:grid-cols-[repeat(var(--columns),minmax(0,1fr))]',
        from === 'lg' && 'lg:grid-cols-[repeat(var(--columns),minmax(0,1fr))]',
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/** One cell: a card (app.css) with room inside, more of it from md. */
export const cell = 'card min-w-0 p-gutter md:p-8';

/**
 * The small label at the top of a cell, with an optional two-digit index. Where it names a
 * section, it's the heading itself (`as`): A heading can't have a paragraph in it.
 */
export function CellLabel({
  as: Tag = 'p',
  index,
  id,
  children,
}: {
  as?: 'p' | 'h2';
  index?: number;
  id?: string;
  children: ReactNode;
}) {
  return (
    <Tag id={id} className="text-muted-foreground flex items-center gap-3 text-xs font-medium">
      {index !== undefined && (
        <span className="text-foreground tabular-nums" aria-hidden="true">
          {String(index).padStart(2, '0')}
        </span>
      )}
      {children}
    </Tag>
  );
}
