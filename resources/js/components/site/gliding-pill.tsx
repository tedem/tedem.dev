import { cn } from '@/lib/utils';
import type { Ref } from 'react';

/**
 * The pill behind the chosen item of a bar, moved by useGlidingPill. It goes inside that item,
 * which is positioned and has the class `group/glide`; the bar is `isolate`, so the pill
 * passes under every label. Held down, it lifts a little, and its rim catches more light.
 */
export function GlidingPill({ ref, className }: { ref: Ref<HTMLSpanElement>; className?: string }) {
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn(
        'bg-foreground/10 pointer-events-none absolute inset-0 -z-10 rounded-full transition-[scale,box-shadow] duration-200 ease-out group-active/glide:shadow-[inset_0_1px_0_rgb(255_255_255/0.7),inset_0_0_0_1px_rgb(255_255_255/0.35)] motion-safe:group-active/glide:scale-[1.05] dark:group-active/glide:shadow-[inset_0_1px_0_rgb(255_255_255/0.3),inset_0_0_0_1px_rgb(255_255_255/0.12)]',
        className,
      )}
    />
  );
}
