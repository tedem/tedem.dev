import { Slider as SliderPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * A slider with one thumb, on Radix's primitive: dragged, pressed anywhere on its track, or
 * moved with the arrow, Page, and Home/End keys. The filled part takes the text color of the
 * slider, so `text-...` tints it. The name goes on the thumb, which is what gets the focus.
 */
export function Slider({
  className,
  'aria-label': label,
  'aria-labelledby': labeledBy,
  'aria-valuetext': valueText,
  ...props
}: ComponentProps<typeof SliderPrimitive.Root> & { 'aria-valuetext'?: string }) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      className={cn(
        'group/slider relative flex h-7 w-full cursor-pointer touch-none items-center select-none data-disabled:pointer-events-none data-disabled:opacity-50 pointer-coarse:h-11',
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track className="bg-foreground/12 relative h-1.5 grow overflow-hidden rounded-full duration-200 group-hover/slider:h-2 group-active/slider:h-2 motion-safe:transition-[height]">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-current" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={label}
        aria-labelledby={labeledBy}
        aria-valuetext={valueText}
        className="focus-visible:ring-ring focus-visible:ring-offset-background block h-5 w-7 cursor-grab rounded-full bg-white shadow-[0_2px_8px_rgb(0_0_0/0.28),0_0_0_0.5px_rgb(0_0_0/0.12)] transition-[scale] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-offset-2 active:cursor-grabbing motion-safe:hover:scale-105 motion-safe:active:scale-115"
      />
    </SliderPrimitive.Root>
  );
}
