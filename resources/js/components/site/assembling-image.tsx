import { cn } from '@/lib/utils';
import { type CSSProperties, useEffect, useRef, useState } from 'react';

const COLUMNS = 8;
const ROWS = 4;

/**
 * The pieces the picture is cut into: where each lies, how far out it starts and when it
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
 * A picture that comes together once it is seen: until then it is a blur, then its pieces
 * drift in from around their places, each sharpening as it lands, while the blur behind them
 * clears (`image-piece` and `image-sharpen` in app.css). It plays once, after the file has
 * loaded. Without JavaScript, or for those who prefer less motion, it is a plain picture.
 */
export function AssemblingImage({
  src,
  alt,
  width,
  height,
  className,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
}) {
  const [state, setState] = useState<'waiting' | 'assembling' | 'done'>('waiting');
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const element = image.current;
    if (!element) return;
    let gone = false;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // A picture that cannot be decoded has nothing to play: show what the browser shows.
        element
          .decode()
          .then(() => !gone && setState(still ? 'done' : 'assembling'))
          .catch(() => !gone && setState('done'));
      },
      { threshold: 0.35 },
    );
    observer.observe(element);

    return () => {
      gone = true;
      observer.disconnect();
    };
  }, []);

  return (
    <div className={cn('glass-rim relative isolate overflow-hidden rounded-2xl', className)}>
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
          state === 'waiting' &&
            'motion-safe:[@media(scripting:enabled)]:scale-110 motion-safe:[@media(scripting:enabled)]:opacity-60 motion-safe:[@media(scripting:enabled)]:blur-xl',
          state === 'assembling' && 'animate-[image-sharpen_1.9s_ease-in-out_both]',
        )}
      />
      {state === 'assembling' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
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
  );
}
