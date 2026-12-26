import { cn } from '@/lib/utils';
import { type CSSProperties, useEffect, useRef, useState } from 'react';

/** How large a cropped picture is drawn: Its 16px text comes out at about 11px. */
const CROP_SCALE = 0.7;

const COLUMNS = 8;
const ROWS = 4;

/**
 * The pieces the picture is cut into: where each lies, how far out it starts, and when it
 * leaves. Scattered by a fixed formula rather than at random, so every visit and the server
 * draw the same; they set off roughly from left to right.
 */
const PIECES = Array.from({ length: COLUMNS * ROWS }, (_, index) => {
  const column = index % COLUMNS;
  const row = Math.floor(index / COLUMNS);
  const scatter = ((index * 37) % 17) / 16; // 0 to 1

  return {
    left: `${(column / COLUMNS) * 100}%`,
    top: `${(row / ROWS) * 100}%`,
    width: `${100 / COLUMNS}%`,
    height: `${100 / ROWS}%`,
    backgroundSize: `${COLUMNS * 100}% ${ROWS * 100}%`,
    backgroundPosition: `${(column / (COLUMNS - 1)) * 100}% ${(row / (ROWS - 1)) * 100}%`,
    '--x': `${Math.round((column - (COLUMNS - 1) / 2) * 14 + (scatter - 0.5) * 60)}px`,
    '--y': `${Math.round((row - (ROWS - 1) / 2) * 26 + (0.5 - scatter) * 70)}px`,
    '--turn': `${Math.round((scatter - 0.5) * 24)}deg`,
    animationDelay: `${Math.round(column * 60 + scatter * 260)}ms`,
  } as CSSProperties;
});

/**
 * A picture that comes together once it's seen: Until then it's a blur, then its pieces
 * drift in from around their places, each sharpening as it lands, while the blur behind them
 * clears (`image-piece` and `image-sharpen` in app.css). It plays once, after the file has
 * loaded. Without JavaScript, on paper, or for those who prefer less motion, it's a plain picture.
 *
 * `crop`: Below md a wide picture would shrink past reading, so a 4:3 frame shows the part
 * that starts at this point instead, at a fixed scale. A wider phone shows more of it.
 */
export function AssemblingImage({
  src,
  alt,
  width,
  height,
  crop,
  className,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** The top left corner of the part, in the picture's own pixels. */
  crop?: { x: number; y: number };
  className?: string;
}) {
  const [state, setState] = useState<'waiting' | 'assembling' | 'done'>('waiting');
  const frame = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const element = image.current;
    if (!element || !frame.current) return;
    let gone = false;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // A picture that can't be decoded has nothing to play: Show what the browser shows.
        element
          .decode()
          .then(() => !gone && setState(still ? 'done' : 'assembling'))
          .catch(() => !gone && setState('done'));
      },
      { threshold: 0.35 },
    );
    // The frame, not the picture: a cropped one never has enough of itself in view.
    observer.observe(frame.current);

    return () => {
      gone = true;
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={frame}
      className={cn(
        'glass-rim relative isolate overflow-hidden rounded-2xl',
        crop && 'max-md:aspect-[4/3] max-md:w-full',
        className,
      )}
    >
      <div
        className={cn('relative', crop && 'max-md:absolute max-md:top-(--top) max-md:left-(--left) max-md:w-(--width)')}
        style={
          crop &&
          ({
            '--top': `${-crop.y * CROP_SCALE}px`,
            '--left': `${-crop.x * CROP_SCALE}px`,
            '--width': `${width * CROP_SCALE}px`,
            '--origin': `${crop.x * CROP_SCALE}px ${crop.y * CROP_SCALE}px`,
          } as CSSProperties)
        }
      >
        <img
          ref={image}
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading="lazy"
          decoding="async"
          onAnimationEnd={() => setState('done')}
          className={cn(
            'block h-auto w-full',
            // Grow and settle around the part in view, not the middle of the whole picture.
            crop && 'max-md:origin-(--origin)',
            state === 'waiting' &&
              'not-print:motion-safe:[@media(scripting:enabled)]:scale-110 not-print:motion-safe:[@media(scripting:enabled)]:opacity-60 not-print:motion-safe:[@media(scripting:enabled)]:blur-xl',
            state === 'assembling' && 'not-print:animate-[image-sharpen_1.9s_ease-in-out_both]',
          )}
        />
        {state === 'assembling' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 print:hidden">
            {PIECES.map((piece, index) => (
              <span
                key={index}
                style={{ ...piece, backgroundImage: `url("${src}")` }}
                className="absolute animate-[image-piece_1.1s_cubic-bezier(0.2,0.8,0.2,1)_both]"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
