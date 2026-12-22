import { useEffect, useLayoutEffect, useRef } from 'react';

/** How long a glide takes, in ms. */
const DURATION = 460;

/** Steps the path is drawn in; the browser fills in between them. */
const STEPS = 30;

/** How much longer the drop gets at full speed, and how much of that it loses in height. */
const STRETCH = 0.22;
const SQUASH = 0.4;

/** One moment of a glide: the drop's center, measured from the new item's, and its size. */
type Moment = { x: number; y: number; width: number; height: number };

type Flight = { animation: Animation; moments: Moment[] };

type Place = { item: Element; flight?: Flight };

/** A spring that does not swing past its end: where it is at `t` (0 to 1) and how fast, both up to 1. */
function spring(t: number) {
  const pull = 7.5;
  const at = (time: number) => 1 - (1 + pull * time) * Math.exp(-pull * time);

  return { position: at(t) / at(1), speed: pull * t * Math.exp(1 - pull * t) };
}

function measure(element: Element): Moment {
  const { left, top, width, height } = element.getBoundingClientRect();

  return { x: left + width / 2, y: top + height / 2, width, height };
}

/** Where the drop is now, in the window: on its item, or on its way there. */
function locate({ item, flight }: Place): Moment {
  const rest = measure(item);
  if (!flight || flight.animation.playState !== 'running') return rest;

  const progress = Math.min(1, Number(flight.animation.currentTime ?? 0) / DURATION);
  const moment = flight.moments[Math.round(progress * STEPS)];

  return { ...moment, x: rest.x + moment.x, y: rest.y + moment.y };
}

function glide(pill: HTMLElement, from: Moment, to: Moment): Flight {
  const distance = Math.abs(from.x - to.x);
  // A short hop stretches less than a trip across the bar.
  const reach = STRETCH * Math.min(1, distance / to.width);

  const moments = Array.from({ length: STEPS + 1 }, (_, step): Moment => {
    const { position, speed } = spring(step / STEPS);
    const left = 1 - position;
    const stretch = reach * speed;

    return {
      x: (from.x - to.x) * left,
      y: (from.y - to.y) * left,
      width: (to.width + (from.width - to.width) * left) * (1 + stretch),
      height: (to.height + (from.height - to.height) * left) * (1 - stretch * SQUASH),
    };
  });

  const animation = pill.animate(
    moments.map(({ x, y, width, height }) => ({
      transform: `translate(${x}px, ${y}px) scale(${width / to.width}, ${height / to.height})`,
    })),
    DURATION,
  );

  // Keeps the ends round while the box is scaled. An animation of its own, so the movement
  // above stays with the compositor and is smooth while the new page renders.
  pill.animate(
    moments.map(({ width, height }) => ({
      borderRadius: `${(height / 2) * (to.width / width)}px / ${to.height / 2}px`,
    })),
    DURATION,
  );

  return { animation, moments };
}

/**
 * Lets the pill behind a bar's chosen item glide to the next one like a drop of glass. The
 * pill is drawn inside the chosen item (GlidingPill), so at rest it always has that item's
 * place and size: in the server's HTML, after fonts load, on resize and in either language. Only
 * when `current` changes does it start from where it was. `null` is a bar with nothing chosen.
 * Items must keep their elements between renders (key them by position).
 */
export function useGlidingPill(current: string | number | null) {
  const pill = useRef<HTMLSpanElement>(null);
  const place = useRef<Place | null>(null);
  const settled = useRef(false);

  useLayoutEffect(() => {
    const element = pill.current;
    const item = element?.parentElement;
    const last = place.current;
    if (last && last.item === item) return;

    place.current = item ? { item } : null;
    // The first choices are the page finding its state (the stored theme, say), not a change.
    if (!element || !item || !settled.current || item.getClientRects().length === 0) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !last?.item.isConnected) {
      element.animate({ opacity: [0, 1] }, { duration: 200, easing: 'ease-out' });
      return;
    }

    place.current = { item, flight: glide(element, locate(last), measure(item)) };
  }, [current]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      settled.current = true;
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  return pill;
}
