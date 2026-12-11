import { cn } from '@/lib/utils';
import type { CSSProperties, ReactNode } from 'react';

/**
 * Cells with one-pixel rules between them and none around the outside, laid out edge to
 * edge inside the frame like the grids on laravel.com/cloud: the gap shows the border
 * colour behind the cells. `columns` is the count from `from` up (md by default); below
 * that the cells stack.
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
      role={Tag === 'ul' || Tag === 'ol' ? 'list' : undefined}
      style={{ '--columns': columns } as CSSProperties}
      className={cn(
        'bg-border border-border grid gap-px border-t',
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

/**
 * Padding and background of one cell; the background hides the rule colour behind it.
 * The side padding is the site gutter, so a row's first cell lines up with the text above.
 */
export const cell = 'bg-background min-w-0 px-6 py-6 md:px-12 md:py-8 lg:px-8 xl:py-10';

/** The small mono label at the top of a cell, with an optional two-digit index. */
export function CellLabel({ index, id, children }: { index?: number; id?: string; children: ReactNode }) {
  return (
    <p id={id} className="text-muted-foreground flex items-center gap-3 text-xs font-medium">
      {index !== undefined && (
        <span className="text-foreground tabular-nums" aria-hidden="true">
          {String(index).padStart(2, '0')}
        </span>
      )}
      {children}
    </p>
  );
}
