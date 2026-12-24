import { ChevronRightIcon } from 'lucide-react';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** The trail of pages above the current one. */
export function Breadcrumb({ className, ...props }: ComponentProps<'nav'>) {
  return <nav aria-label="breadcrumb" data-slot="breadcrumb" className={cn('min-w-0', className)} {...props} />;
}

/** The list of steps in the trail, always one line: A long last step is cut, but the ones before it aren't. */
export function BreadcrumbList({ className, ...props }: ComponentProps<'ol'>) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn('text-muted-foreground flex min-w-0 items-center gap-2 text-sm whitespace-nowrap', className)}
      {...props}
    />
  );
}

/** One step of the trail. */
export function BreadcrumbItem({ className, ...props }: ComponentProps<'li'>) {
  return (
    <li
      data-slot="breadcrumb-item"
      className={cn('inline-flex shrink-0 items-center gap-2 last:min-w-0 last:shrink', className)}
      {...props}
    />
  );
}

/** A step that links back to its page. With `asChild` it styles the router's link. */
export function BreadcrumbLink({ asChild, className, ...props }: ComponentProps<'a'> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'a';

  return (
    <Comp data-slot="breadcrumb-link" className={cn('hover:text-foreground transition-colors', className)} {...props} />
  );
}

/** The last step: the page you are on. */
export function BreadcrumbPage({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      data-slot="breadcrumb-page"
      role="link"
      aria-disabled="true"
      aria-current="page"
      className={cn('text-foreground truncate font-normal', className)}
      {...props}
    />
  );
}

/** The mark between two steps; a chevron unless given another. */
export function BreadcrumbSeparator({ children, className, ...props }: ComponentProps<'li'>) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn('shrink-0 [&>svg]:size-4', className)}
      {...props}
    >
      {children ?? <ChevronRightIcon />}
    </li>
  );
}
