import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** A framed block of related content. */
export function Card({ className, size = 'default', ...props }: ComponentProps<'div'> & { size?: 'default' | 'sm' }) {
  return (
    <div
      data-slot="card"
      data-size={size}
      className={cn(
        'group/card bg-card text-card-foreground ring-foreground/10 flex flex-col gap-6 overflow-hidden rounded-2xl py-(--card-spacing) text-sm shadow-xs ring-1 [--card-spacing:var(--spacing-gutter)] has-[>img:first-child]:pt-0 data-[size=sm]:gap-4 data-[size=sm]:[--card-spacing:--spacing(4)] md:data-[size=default]:[--card-spacing:--spacing(8)] *:[img:first-child]:rounded-t-2xl *:[img:last-child]:rounded-b-2xl',
        className,
      )}
      {...props}
    />
  );
}

/** The card's title and description. */
export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        'group/card-header @container/card-header grid auto-rows-min items-start gap-2 rounded-t-2xl px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)',
        className,
      )}
      {...props}
    />
  );
}

/** What the card is about. */
export function CardTitle({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-title"
      className={cn('font-heading text-lg leading-snug font-medium group-data-[size=sm]/card:text-base', className)}
      {...props}
    />
  );
}

/** A line under the title. */
export function CardDescription({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-description" className={cn('text-muted-foreground text-sm', className)} {...props} />;
}

/** The body of the card. */
export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div data-slot="card-content" className={cn('flex flex-col gap-3 px-(--card-spacing)', className)} {...props} />
  );
}
