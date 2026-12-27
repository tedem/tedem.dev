import BrandMark from '@/components/shared/brand-mark';
import { playSound } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import { type PointerEvent, useEffect, useRef } from 'react';

/** Pixels the pointer has to travel before a press counts as a drag rather than a click. */
const DRAG_THRESHOLD = 4;

/** Release speed (px/ms) above which the mark is thrown instead of springing back. */
const THROW_SPEED = 0.45;

/** Share of its speed the mark keeps when it hits an edge of the window. */
const BOUNCE = 0.72;

/** How long the mark rests where it stopped before it glides home. */
const REST_MS = 2200;

/** Dispatch this on `window` (the terminal's `logo` command does) to throw the mark. */
export const THROW_LOGO_EVENT = 'tedem:throw-logo';

type Offset = { x: number; y: number; angle: number };

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The header's logo square, which can be picked up and thrown. Dragged, it follows the
 * pointer and leans into the movement; let go gently, it springs back. Thrown, it flies on
 * in that direction, bounces off the edges of the window, slows down, rests a moment, and
 * glides back to its place. It can be caught again mid-flight, and goes home when let go.
 *
 * A press on it at home that doesn't move stays a click on the link around it; a drag or a
 * catch swallows that click so the page doesn't change. Everything is written straight to the
 * element's transform, so React doesn't re-render while it moves. Without motion it still
 * drags but returns at once.
 */
export function DraggableMark({ className }: { className?: string }) {
  const mark = useRef<HTMLSpanElement>(null);
  const offset = useRef<Offset>({ x: 0, y: 0, angle: 0 });
  const drag = useRef<{
    id: number;
    touch: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    samples: { x: number; y: number; t: number }[];
    moved: boolean;
  } | null>(null);
  const dragged = useRef(false);
  const frame = useRef(0);
  const rest = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The latest fly(), for the window listener bound once below.
  const flyRef = useRef<(vx: number, vy: number) => void>(() => {});

  const render = (transition = 'none') => {
    const element = mark.current;
    if (!element) return;
    const { x, y, angle } = offset.current;
    element.style.transition = transition;
    element.style.transform = `translate(${x}px, ${y}px) rotate(${angle}deg)`;
  };

  const stop = () => {
    cancelAnimationFrame(frame.current);
    clearTimeout(rest.current);
  };

  /** Stops where it's seen: On its way home, it isn't yet where its offset says. */
  const hold = () => {
    stop();
    if (!mark.current) return;
    const { a, b, e, f } = new DOMMatrix(getComputedStyle(mark.current).transform);
    offset.current = { x: e, y: f, angle: (Math.atan2(b, a) * 180) / Math.PI };
    render();
  };

  const goHome = () => {
    stop();
    offset.current = { x: 0, y: 0, angle: 0 };
    render(reducedMotion() ? 'none' : 'transform 900ms cubic-bezier(0.34, 1.3, 0.64, 1)');
  };

  /** Flies from the current offset at (vx, vy) px/ms until friction stops it. */
  const fly = (startVx: number, startVy: number) => {
    stop();
    const element = mark.current;
    if (!element || reducedMotion()) return goHome();

    let vx = startVx;
    let vy = startVy;
    let spin = startVx * 40;
    let last = performance.now();

    // The window's edges, measured from the mark's home position. Rotation is ignored:
    // The box is measured without it, and where the mark really is, not on its way there.
    render();
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const now = element.getBoundingClientRect();
    const homeLeft = now.left + now.width / 2 - width / 2 - offset.current.x;
    const homeTop = now.top + now.height / 2 - height / 2 - offset.current.y;
    const bounds = {
      minX: -homeLeft,
      maxX: window.innerWidth - homeLeft - width,
      minY: -homeTop,
      maxY: window.innerHeight - homeTop - height,
    };

    const step = (time: number) => {
      const dt = Math.min(32, time - last);
      last = time;
      const o = offset.current;

      o.x += vx * dt;
      o.y += vy * dt;

      if (o.x < bounds.minX || o.x > bounds.maxX) {
        o.x = Math.max(bounds.minX, Math.min(bounds.maxX, o.x));
        if (Math.abs(vx) > 0.15) playSound('thud');
        vx = -vx * BOUNCE;
        spin = -spin * BOUNCE;
      }
      if (o.y < bounds.minY || o.y > bounds.maxY) {
        o.y = Math.max(bounds.minY, Math.min(bounds.maxY, o.y));
        if (Math.abs(vy) > 0.15) playSound('thud');
        vy = -vy * BOUNCE;
      }

      const friction = Math.pow(0.9975, dt);
      vx *= friction;
      vy *= friction;
      spin *= friction;
      o.angle = (o.angle + spin * (dt / 16)) % 360;
      render();

      if (Math.hypot(vx, vy) > 0.02) {
        frame.current = requestAnimationFrame(step);
      } else {
        rest.current = setTimeout(goHome, REST_MS);
      }
    };

    frame.current = requestAnimationFrame(step);
  };

  flyRef.current = fly;

  // The dot of "//." looks toward the pointer, and dozes off (sinks and fades) when the
  // pointer has been still for a while. Mouse and pen only; not without motion.
  useEffect(() => {
    if (reducedMotion()) return;
    const element = mark.current;
    const dot = element?.querySelector<HTMLElement>('[data-brand-dot]');
    if (!element || !dot) return;

    let sleep: ReturnType<typeof setTimeout>;
    const doze = () => {
      dot.style.transform = 'translate(0, 1.5px)';
      dot.style.opacity = '0.35';
    };

    const onMove = (event: globalThis.PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const box = element.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const distance = Math.hypot(dx, dy) || 1;
      const reach = Math.min(2, distance / 40);
      dot.style.opacity = '1';
      dot.style.transform = `translate(${(dx / distance) * reach}px, ${(dy / distance) * reach}px)`;
      clearTimeout(sleep);
      sleep = setTimeout(doze, 15_000);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      clearTimeout(sleep);
    };
  }, []);

  // The terminal (and anything else) can throw the mark: down and to the right, at random.
  useEffect(() => {
    const onThrow = () => flyRef.current(1.2 + Math.random() * 1.4, 0.6 + Math.random() * 1.2);
    window.addEventListener(THROW_LOGO_EVENT, onThrow);
    return () => {
      window.removeEventListener(THROW_LOGO_EVENT, onThrow);
      cancelAnimationFrame(frame.current);
      clearTimeout(rest.current);
    };
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLSpanElement>) => {
    // A second finger doesn't take over from the first.
    if (event.button !== 0 || drag.current) return;
    // Stops the browser starting its own drag of the link (and selecting text) instead.
    if (event.pointerType === 'mouse') event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    hold(); // Caught mid-flight or on its way home: It stays where it is.
    drag.current = {
      id: event.pointerId,
      touch: event.pointerType !== 'mouse',
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.current.x,
      originY: offset.current.y,
      samples: [{ x: event.clientX, y: event.clientY, t: event.timeStamp }],
      moved: false,
    };
    dragged.current = false;
  };

  const onPointerMove = (event: PointerEvent<HTMLSpanElement>) => {
    const state = drag.current;
    if (state?.id !== event.pointerId) return;

    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    if (!state.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;

    state.moved = true;
    const previous = state.samples[state.samples.length - 1];
    state.samples = [...state.samples.slice(-4), { x: event.clientX, y: event.clientY, t: event.timeStamp }];

    // Lean into the movement, a few degrees at most, and gradually: The place itself has no
    // transition, so the mark stays right under the finger.
    const lean = Math.max(-18, Math.min(18, (event.clientX - previous.x) * 1.5));
    offset.current = {
      x: state.originX + dx,
      y: state.originY + dy,
      angle: offset.current.angle * 0.75 + lean * 0.25,
    };
    render();
  };

  const release = (event: PointerEvent<HTMLSpanElement>) => {
    const state = drag.current;
    if (state?.id !== event.pointerId) return;
    drag.current = null;
    // Taken away by the browser, not let go: no throw, and no click follows.
    if (event.type === 'pointercancel') return goHome();
    if (!state.moved) {
      // Caught away from its place: The press was for the mark, not for the link.
      if (state.originX !== 0 || state.originY !== 0) {
        dragged.current = true;
        goHome();
      }
      return;
    }

    dragged.current = true;

    // Speed over the last few moves (px/ms); a pause before letting go means no throw.
    const first = state.samples[0];
    const latest = state.samples[state.samples.length - 1];
    const elapsed = event.timeStamp - first.t;
    const vx = elapsed > 0 ? (event.clientX - first.x) / elapsed : 0;
    const vy = elapsed > 0 ? (event.clientY - first.y) / elapsed : 0;

    if (event.timeStamp - latest.t < 100 && Math.hypot(vx, vy) > THROW_SPEED) {
      fly(vx, vy);
    } else {
      goHome();
    }
  };

  return (
    <span
      ref={mark}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      // A drag ends with a click on the link; this one isn't a visit.
      onClickCapture={(event) => {
        if (!dragged.current) return;
        dragged.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
      onDragStart={(event) => event.preventDefault()}
      // A long press on a link opens a menu on phones, in the middle of the drag.
      onContextMenu={(event) => drag.current?.touch && event.preventDefault()}
      className={cn(
        'relative z-10 inline-flex cursor-grab touch-none will-change-transform select-none [-webkit-touch-callout:none] active:cursor-grabbing',
        className,
      )}
    >
      {/* A circle here, to sit in the round end of the header's capsule. */}
      <BrandMark className="size-8 rounded-full text-sm" />
    </span>
  );
}
