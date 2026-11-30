import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

/*
 * The post page's side rails are a stack of small bordered cards (author, sharing, reading,
 * stats). Each starts with this strip: its name on the left, a detail on the right.
 */
export function RailCardHeader({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'text-muted-foreground bg-muted/40 flex items-center justify-between gap-2 px-3 py-2 font-mono text-[0.6875rem]',
        className,
      )}
    >
      {children}
    </div>
  );
}
