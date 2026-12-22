import BrandMark from '@/components/shared/brand-mark';
import { playSound } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';
import { type PointerEvent, useRef, useState } from 'react';

/**
 * The 404 page's way out: drag the logo into the hole and fall through to the home page.
 * Missed, the logo slides back to where it started. The buttons above do the same for
 * keyboards and screen readers, so the game itself is hidden from assistive tech.
 */
export function HoleGame({ href, hint }: { href: string; hint: string }) {
  const mark = useRef<HTMLDivElement>(null);
  const hole = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [falling, setFalling] = useState(false);
  const [near, setNear] = useState(false);

  const move = (x: number, y: number, transition = 'none') => {
    if (!mark.current) return;
    mark.current.style.transition = transition;
    mark.current.style.transform = `translate(${x}px, ${y}px)`;
  };

  /** Whether the centre of the logo is over the hole. */
  const overHole = () => {
    if (!mark.current || !hole.current) return false;
    const m = mark.current.getBoundingClientRect();
    const h = hole.current.getBoundingClientRect();
    const x = m.left + m.width / 2;
    const y = m.top + m.height / 2;
    return x > h.left && x < h.right && y > h.top && y < h.bottom;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (falling) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, y: event.clientY };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    move(event.clientX - start.current.x, event.clientY - start.current.y);
    setNear(overHole());
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    start.current = null;

    if (!overHole()) {
      setNear(false);
      return move(0, 0, 'transform 500ms cubic-bezier(0.34, 1.4, 0.64, 1)');
    }

    // Into the hole: drop to its centre, shrink and spin away, then go home.
    const m = mark.current!.getBoundingClientRect();
    const h = hole.current!.getBoundingClientRect();
    const cx = dx + (h.left + h.width / 2 - (m.left + m.width / 2));
    const cy = dy + (h.top + h.height / 2 - (m.top + m.height / 2));
    setFalling(true);
    playSound('thud');
    mark.current!.style.transition = 'transform 650ms cubic-bezier(0.55, 0, 0.75, 0), opacity 650ms ease-in';
    mark.current!.style.transform = `translate(${cx}px, ${cy}px) scale(0.05) rotate(540deg)`;
    mark.current!.style.opacity = '0';
    setTimeout(() => router.visit(href), 700);
  };

  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      <div className="card relative flex h-40 max-w-xl items-center justify-between overflow-hidden rounded-3xl px-8 select-none">
        <div
          ref={mark}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="relative z-10 cursor-grab touch-none active:cursor-grabbing"
        >
          <BrandMark className="size-12 text-lg" />
        </div>

        <div
          ref={hole}
          className={cn(
            'size-20 rounded-full bg-neutral-950 transition-transform duration-300 dark:bg-black dark:ring-1 dark:ring-white/10',
            'shadow-[inset_0_6px_14px_rgb(0_0_0/0.6)]',
            near && 'scale-110',
            falling && 'scale-125',
          )}
        />
      </div>
      <p className="text-muted-foreground text-xs font-medium">{hint}</p>
    </div>
  );
}
