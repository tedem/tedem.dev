import { cell, CellLabel, Cells } from '@/components/site/cells';
import { GUTTER } from '@/components/site/container';
import SectionHeader from '@/components/site/section-header';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

/**
 * A home page section, laid out like the ones on laravel.com/cloud: the heading in the
 * gutter, then a grid of cells that runs edge to edge, ruled by hairlines. The section
 * has no bottom padding, so the cells meet the next section's top rule.
 */
export function HomeSection({
  id,
  eyebrow,
  title,
  description,
  action,
  children,
}: {
  id: string;
  eyebrow: string;
  title: ReactNode;
  description: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-border scroll-mt-16 border-t">
      <div className={cn('pt-16 pb-10 lg:pt-20', GUTTER)}>
        <SectionHeader id={`${id}-title`} eyebrow={eyebrow} title={title} description={description} action={action} />
      </div>

      {children}
    </section>
  );
}

export { cell, CellLabel, Cells };
