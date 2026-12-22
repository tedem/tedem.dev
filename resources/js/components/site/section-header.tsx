import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type SectionHeaderProps = {
  /** Id of the <h2>. The parent <section> points at it with aria-labelledby. */
  id: string;
  /** Short mono label above the title, e.g. "Approach". */
  eyebrow: string;
  /** The title, set large. */
  title: ReactNode;
  /** A line under the title, smaller and softer. */
  description: ReactNode;
  /** Something to the right of the header, such as an "All posts" link. */
  action?: ReactNode;
  className?: string;
};

/**
 * How every section opens: a small mono label, the title set large, and the description
 * under it in a smaller, softer size.
 */
export default function SectionHeader({ id, eyebrow, title, description, action, className }: SectionHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-x-12 gap-y-6', className)}>
      <div className="max-w-3xl">
        <p className="text-muted-foreground text-xs font-medium">{eyebrow}</p>
        <h2
          id={id}
          className="mt-5 text-[min(2rem,9.5vw)]/[1.1] font-medium tracking-[-0.04em] text-balance sm:text-[2.5rem]/[1.05]"
        >
          {title}
        </h2>
        <p className="text-muted-foreground mt-4 max-w-[37.25rem] text-[1.0625rem]/[1.5] tracking-[-0.01em] text-pretty">
          {description}
        </p>
      </div>

      {action}
    </div>
  );
}
