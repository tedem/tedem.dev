import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { variants, type VariantProps } from '@/ui/variants';

/**
 * The classes of a button, for a link or anything else that should look like one. Always a
 * capsule, set here and not by the page around it: A dialog is drawn outside of its page.
 * Heights, sides, and the room around an icon are those of docs/layout.md.
 */
export const buttonVariants = variants(
  "group/button touch-hit inline-flex shrink-0 items-center justify-center rounded-full border border-transparent text-sm font-medium tracking-[-0.01em] whitespace-nowrap transition-[color,background-color,border-color,box-shadow,opacity,scale] outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-safe:active:not-aria-[haspopup]:scale-97 motion-reduce:active:not-aria-[haspopup]:opacity-80 [&_svg]:transition-transform [&_svg]:duration-200 motion-safe:hover:[&_.lucide-arrow-right]:translate-x-0.5 motion-safe:hover:[&_.lucide-chevron-right]:translate-x-0.5 motion-safe:hover:[&_.lucide-chevron-left]:-translate-x-0.5 motion-safe:hover:[&_.lucide-arrow-left]:-translate-x-0.5 motion-safe:hover:[&_.lucide-arrow-down]:translate-y-0.5 motion-safe:hover:[&_.lucide-arrow-up-right]:translate-x-0.5 motion-safe:hover:[&_.lucide-arrow-up-right]:-translate-y-0.5 [&_.lucide-check]:animate-in motion-safe:[&_.lucide-check]:zoom-in-50 [&_.lucide-check]:fade-in-0 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variant: {
      default: 'bg-primary text-primary-foreground hover:bg-primary/85',
      outline:
        'border-input bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground',
      secondary:
        'bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
      ghost:
        'hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50',
      destructive:
        'bg-destructive/10 text-[color-mix(in_oklab,var(--destructive),black_15%)] dark:text-destructive hover:bg-destructive/20 focus-visible:ring-destructive dark:bg-destructive/20 dark:hover:bg-destructive/30',
      // The line draws itself as slowly as everywhere, the color as fast as in the other buttons.
      link: 'text-primary link-slide transition-[background-size,color] [transition-duration:400ms,150ms] motion-reduce:transition-none',
    },
    size: {
      default: 'h-9 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3',
      xs: "h-6 gap-1.5 px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
      sm: 'h-8 gap-2 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
      lg: 'h-10 gap-2 px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4',
      icon: 'size-9',
      'icon-xs': "size-6 [&_svg:not([class*='size-'])]:size-3",
      'icon-sm': 'size-8',
      'icon-lg': 'size-10',
    },
  },
  { variant: 'default', size: 'default' },
);

/** A button in one of the site's looks and sizes. With `asChild` it styles a link instead. */
export function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
