import { cn } from '@/lib/utils';
import { useEffect, useRef } from 'react';

/** The grid the CSS dots sit on; each dot is centred in its tile. */
const GRID = 16;

/** How far (px) the pointer reaches into the field. */
const REACH = 88;

/** How long (ms) a point of the pointer's trail keeps the dots under it raised. */
const TRAIL_MS = 700;

type TrailPoint = { x: number; y: number; t: number };

/**
 * Raises the dots near the pointer: they swell and darken, and a fading trail follows the
 * pointer as it passes, like a wave through the grid. Drawn on a canvas over the CSS dots,
 * only while something moves; mouse and pen only, never without motion.
 */
function usePointerRipple(
  field: React.RefObject<HTMLDivElement | null>,
  canvas: React.RefObject<HTMLCanvasElement | null>,
) {
  useEffect(() => {
    const root = field.current;
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!root || !element || !context) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let width = 0;
    let height = 0;
    let frame = 0;
    let trail: TrailPoint[] = [];

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      width = root.clientWidth;
      height = root.clientHeight;
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = (now: number) => {
      frame = 0;
      trail = trail.filter((point) => now - point.t < TRAIL_MS);
      context.clearRect(0, 0, width, height);
      if (trail.length === 0) return;

      // The strongest pull on each dot, from any point of the trail.
      const lift = new Map<number, number>();
      const columns = Math.ceil(width / GRID);
      for (const point of trail) {
        const life = Math.min(1, 1 - (now - point.t) / TRAIL_MS);
        const fromColumn = Math.max(0, Math.floor((point.x - REACH) / GRID));
        const toColumn = Math.min(columns - 1, Math.ceil((point.x + REACH) / GRID));
        const fromRow = Math.max(0, Math.floor((point.y - REACH) / GRID));
        const toRow = Math.min(Math.ceil(height / GRID) - 1, Math.ceil((point.y + REACH) / GRID));

        for (let row = fromRow; row <= toRow; row++) {
          for (let column = fromColumn; column <= toColumn; column++) {
            const distance = Math.hypot(column * GRID + GRID / 2 - point.x, row * GRID + GRID / 2 - point.y);
            if (distance >= REACH) continue;
            const falloff = (1 - distance / REACH) ** 2 * life;
            const key = row * columns + column;
            if (falloff > (lift.get(key) ?? 0)) lift.set(key, falloff);
          }
        }
      }

      context.fillStyle = getComputedStyle(element).color;
      for (const [key, amount] of lift) {
        const x = (key % columns) * GRID + GRID / 2;
        const y = Math.floor(key / columns) * GRID + GRID / 2;
        context.globalAlpha = 0.22 + amount * 0.6;
        context.beginPath();
        context.arc(x, y, 1 + amount * 1.6, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;

      frame = requestAnimationFrame(draw);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const box = root.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      if (x < -REACH || y < -REACH || x > box.width + REACH || y > box.height + REACH) return;
      trail.push({ x, y, t: performance.now() });
      if (trail.length > 40) trail = trail.slice(-40);
      if (!frame) frame = requestAnimationFrame(draw);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, [field, canvas]);
}

/**
 * Dots on a 16px grid that fade out towards the text, for the right side of a page's
 * header. Near the pointer they swell and darken. Place it in a positioned parent.
 */
export function DotField({ className }: { className?: string }) {
  const field = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  usePointerRipple(field, canvas);

  return (
    <div
      ref={field}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute bg-[radial-gradient(color-mix(in_oklch,var(--foreground)_22%,transparent)_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_top_right,black,transparent_70%)] bg-size-[16px_16px]',
        className,
      )}
    >
      <canvas ref={canvas} className="text-foreground absolute inset-0 size-full" />
    </div>
  );
}
