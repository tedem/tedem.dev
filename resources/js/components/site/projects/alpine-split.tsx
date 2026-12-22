import indexDark from '@/../images/projects/alpine/index-dark.jpg';
import indexLight from '@/../images/projects/alpine/index.jpg';
import { useMessages } from '@/i18n';
import { Moon, Sun } from 'lucide-react';
import { type CSSProperties, useEffect, useRef, useState } from 'react';

/*
 * Alpine's forum index at the top of its story, light on one side of a handle and dark on the
 * other. The handle is drawn; what is dragged, tapped or moved with the arrow keys is a range
 * input lying over the picture. The first time it is seen it moves a little by itself, to show
 * that it can. Without JavaScript it is the picture, half and half.
 */

/** Where it rests, in percent, how far it goes to show itself, and for how many milliseconds. */
const MIDDLE = 50;
const NUDGE = 12;
const NUDGE_TIME = 1700;

/**
 * As wide as the panel, from the top down; on a phone at a fixed scale (0.7) from where the
 * forum begins, so its text can still be read.
 */
const picture = 'absolute top-0 left-0 h-auto w-full max-w-none select-none max-md:-left-[56px] max-md:w-[1008px]';

export function AlpineSplit() {
  const copy = useMessages().productPages.alpine.split;
  const [at, setAt] = useState(MIDDLE);
  const input = useRef<HTMLInputElement>(null);
  const touched = useRef(false);

  useEffect(() => {
    const element = input.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const step = (now: number) => {
          if (touched.current) return;
          const k = Math.min(1, Math.max(0, (now - start) / NUDGE_TIME));
          // Out to one side and back, slow at both ends.
          setAt(MIDDLE + (NUDGE * (1 - Math.cos(k * Math.PI * 2))) / 2);
          if (k < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    observer.observe(element);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="absolute inset-0" style={{ '--at': `${at}%` } as CSSProperties}>
      <img src={indexLight} alt={copy.alt} width={1440} height={900} decoding="async" className={picture} />
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden [clip-path:inset(0_0_0_var(--at))]">
        <img src={indexDark} alt="" width={1440} height={900} decoding="async" className={picture} />
      </div>

      <input
        ref={input}
        type="range"
        min={0}
        max={100}
        step="any"
        value={at}
        aria-label={copy.label}
        aria-valuetext={copy.value(Math.round(at))}
        onPointerDown={() => {
          touched.current = true;
        }}
        onKeyDown={(event) => {
          touched.current = true;
          // `any` lets a drag run smoothly; the arrow keys take steps one can see.
          const by = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[event.key];
          if (by === undefined) return;
          event.preventDefault();
          setAt((now) => Math.min(100, Math.max(0, now + by)));
        }}
        onChange={(event) => {
          touched.current = true;
          setAt(Number(event.target.value));
        }}
        className="split-range peer"
      />

      <div
        aria-hidden="true"
        className="peer-focus-visible:[&>span]:ring-ring pointer-events-none absolute inset-0 z-10 translate-x-(--at) peer-focus-visible:[&>span]:ring-2 peer-focus-visible:[&>span]:ring-offset-2"
      >
        <div className="absolute inset-y-0 -left-px w-0.5 bg-white shadow-[0_0_0_0.5px_rgb(0_0_0/0.2),0_0_12px_rgb(0_0_0/0.25)]" />
        <span className="absolute top-1/2 left-0 flex h-11 -translate-1/2 items-center gap-3 rounded-full bg-white px-3.5 text-neutral-900 shadow-[0_6px_20px_-4px_rgb(0_0_0/0.45),0_0_0_0.5px_rgb(0_0_0/0.15)]">
          <Sun className="size-4" />
          <Moon className="size-4" />
        </span>
      </div>
    </div>
  );
}
