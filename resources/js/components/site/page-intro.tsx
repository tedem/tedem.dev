import { GUTTER } from '@/components/site/container';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

/**
 * The top of every inner page: the title 80px below the floating site header (128px from
 * md), 40px from the bottom (48px from lg), a large medium-weight title and a 17px lead,
 * 24px apart. `children` follow the lead.
 */
export default function PageIntro({
  title,
  lead,
  children,
  className,
}: {
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('relative isolate flex flex-col gap-6 pt-20 pb-10 md:pt-32 lg:pb-12', GUTTER, className)}>
      <h1 className="text-[min(2.5rem,11.5vw)]/[1.05] font-medium tracking-[-0.05em] text-balance sm:text-[3.5rem]/[1.02] lg:text-[4.5rem]/[1]">
        {title}
      </h1>

      {lead && (
        <p className="text-muted-foreground max-w-[37.25rem] text-[1.0625rem]/[1.5] font-medium tracking-[-0.01em] text-pretty md:max-w-none lg:max-w-[calc(100%*10/12)] xl:max-w-[calc(100%*8/12)] 2xl:max-w-[calc(100%*7/12)]">
          {lead}
        </p>
      )}

      {children}
    </header>
  );
}
