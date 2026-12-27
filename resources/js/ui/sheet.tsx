import { XIcon } from 'lucide-react';
import { Dialog as SheetPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { useBackCloses } from '@/hooks/use-back-closes';
import { cn } from '@/lib/utils';
import { Button } from '@/ui/button';

/**
 * A panel that slides in from an edge of the screen: the admin's menu on a phone, a post's
 * contents. With `backCloses`, the browser's Back closes it too, for one opened with `open`.
 */
export function Sheet({
  backCloses = false,
  ...props
}: ComponentProps<typeof SheetPrimitive.Root> & { backCloses?: boolean }) {
  useBackCloses(backCloses && props.open === true, props.onOpenChange);

  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

/** The control that opens the panel; it gets the focus back when the panel closes. */
export function SheetTrigger(props: ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

/** The panel itself, over a dimmed page, sliding in from `side`. */
export function SheetContent({
  className,
  children,
  side = 'right',
  showCloseButton = true,
  closeLabel = 'Close',
  ...props
}: ComponentProps<typeof SheetPrimitive.Content> & {
  side?: 'top' | 'right' | 'bottom' | 'left';
  showCloseButton?: boolean;
  /** The close button's accessible name; pass a translated one on the public site. */
  closeLabel?: string;
}) {
  return (
    <SheetPrimitive.Portal data-slot="sheet-portal">
      <SheetPrimitive.Overlay
        data-slot="sheet-overlay"
        className="data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs"
      />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          'bg-popover text-popover-foreground data-open:animate-in data-open:fade-in-0 motion-safe:data-[side=bottom]:data-open:slide-in-from-bottom-10 motion-safe:data-[side=left]:data-open:slide-in-from-left-10 motion-safe:data-[side=right]:data-open:slide-in-from-right-10 motion-safe:data-[side=top]:data-open:slide-in-from-top-10 data-closed:animate-out data-closed:fade-out-0 motion-safe:data-[side=bottom]:data-closed:slide-out-to-bottom-10 motion-safe:data-[side=left]:data-closed:slide-out-to-left-10 motion-safe:data-[side=right]:data-closed:slide-out-to-right-10 motion-safe:data-[side=top]:data-closed:slide-out-to-top-10 fixed z-50 flex flex-col gap-4 bg-clip-padding text-sm shadow-lg transition duration-200 ease-in-out data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm',
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close data-slot="sheet-close" asChild>
            <Button variant="ghost" className="absolute top-4 right-4" size="icon-sm">
              <XIcon />
              <span className="sr-only">{closeLabel}</span>
            </Button>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}

/** The panel's title and description. */
export function SheetHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="sheet-header" className={cn('p-gutter flex flex-col gap-2', className)} {...props} />;
}

/** What the panel is; screen readers announce it when it opens. */
export function SheetTitle({ className, ...props }: ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn('font-heading text-foreground text-lg leading-snug font-medium', className)}
      {...props}
    />
  );
}

/** A line under the title. */
export function SheetDescription({ className, ...props }: ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn('text-muted-foreground text-sm', className)}
      {...props}
    />
  );
}
