import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

/**
 * The one size of a section's title, for the few that are not set by SectionHeader: 32px on a
 * phone and 40px above, clearly over the 24px of the largest card title. With enlarged text it
 * stops growing where a long word would no longer fit (page-intro.tsx does the same).
 */
export const sectionTitle =
  'text-[min(2rem,9.5vw)]/[1.1] font-medium tracking-[-0.04em] text-balance sm:text-[min(2.5rem,9.5vw)]/[1.05]';

type SectionHeaderProps = {
  /** Id of the <h2>. The parent <section> points at it with aria-labelledby. */
  id: string;
  /** Short label above the title, e.g. "Approach", or something drawn in its place. */
  eyebrow: ReactNode;
  /** The title, set large. */
  title: ReactNode;
  /** A line under the title, smaller and softer. */
  description?: ReactNode;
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
        {typeof eyebrow === 'string' ? <p className="text-muted-foreground text-xs font-medium">{eyebrow}</p> : eyebrow}
        <h2 id={id} className={cn('mt-5', sectionTitle)}>
          {title}
        </h2>
        {description && (
          <p className="text-muted-foreground mt-4 max-w-[37.25rem] text-[1.0625rem]/[1.5] tracking-[-0.01em] text-pretty">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}
