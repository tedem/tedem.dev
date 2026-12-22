import { cell, CellLabel, Cells } from '@/components/site/cells';
import { GUTTER, SECTION_TOP } from '@/components/site/container';
import SectionHeader from '@/components/site/section-header';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

/**
 * A home page section: the heading in the gutter, then its cards. The space above each
 * section separates it from the one before; there are no rules between them.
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
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20">
      <div className={cn('pb-8 md:pb-10', SECTION_TOP, GUTTER)}>
        <SectionHeader id={`${id}-title`} eyebrow={eyebrow} title={title} description={description} action={action} />
      </div>

      {children}
    </section>
  );
}

export { cell, CellLabel, Cells };
