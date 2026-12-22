import { DRAWINGS, Sheet } from '@/components/site/projects/drawings';
import type { FeaturedProjectKey } from '@/content/projects';
import { cn } from '@/lib/utils';
import { type CSSProperties, useEffect, useRef, useState } from 'react';

/** What has drawn itself since the page was loaded. Only an effect adds to it, so never the server. */
const drawn = new Set<FeaturedProjectKey>();

/**
 * A product's drawing behind the top of its card, on a wash of its color that fades into the
 * card; `beside` the text instead, over the left half of a wide card. It draws itself once, when
 * enough of it is in view, `wait` ms late (`drawing-once` in app.css); who comes back to the page
 * finds it finished. From md only: on a phone it is not displayed, so it is neither laid out nor
 * ever seen by the observer.
 */
export function ProductPicture({
  product,
  beside,
  wait = 0,
}: {
  product: Exclude<FeaturedProjectKey, 'settiny'>;
  beside?: boolean;
  wait?: number;
}) {
  const [state, setState] = useState(() => (drawn.has(product) ? 'finished' : 'waiting'));
  const box = useRef<HTMLDivElement>(null);
  const { color, draw: Draw } = DRAWINGS[product];

  useEffect(() => {
    if (!box.current || drawn.has(product)) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        drawn.add(product);
        setState('drawing');
      },
      { threshold: 0.6 },
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [product]);

  return (
    <div
      ref={box}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 max-md:hidden',
        beside && '@xl:right-1/2 @xl:h-full',
        color,
      )}
    >
      <span
        className={cn(
          'absolute inset-0 bg-[radial-gradient(90%_100%_at_50%_0%,currentColor,transparent)] opacity-14',
          beside && '@xl:bg-[radial-gradient(100%_130%_at_0%_0%,currentColor,transparent)]',
        )}
      />
      {/* Always at one size, so that every card has the same line weight; what reaches its sides
          fades out there, however wide the card is. */}
      <span
        data-state={state}
        style={{ '--wait': `${wait}ms` } as CSSProperties}
        className={cn(
          'drawing-once absolute top-7 left-1/2 h-33 w-99 -translate-x-1/2 [mask-image:linear-gradient(to_right,transparent_8%,#000_22%,#000_78%,transparent_92%)]',
          beside && '@xl:top-1/2 @xl:-translate-y-1/2',
        )}
      >
        <Sheet className="size-full">
          <Draw />
        </Sheet>
      </span>
    </div>
  );
}
