import BrandMark from '@/components/shared/brand-mark';
import { playSound } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';
import { useEffect, useRef } from 'react';

/*
 * The 404 page's way out: Drag the logo into the hole and fall through to the home page. The
 * floor and the hole are drawn on a canvas, the logo is a link on top of it. Near the hole
 * the logo leans in, and the floor sinks further; let go elsewhere, it springs back. A click,
 * a tap, or Enter makes it jump in by itself, so nobody has to drag, and without scripts it's
 * a plain link. Draws only while something moves.
 */

/** Pixels the pointer has to travel before a press counts as a drag rather than a click. */
const DRAG_THRESHOLD = 4;
/** How far the floor is tipped toward the reader: A circle on it is this high for its width. */
const TILT = 0.46;
/** Where the hole is, as shares of the stage. */
const HOLE = { x: 0.65, y: 0.56 };
/** The room the logo always keeps to the card's edges. */
const EDGE = 14;
/** Seconds from over the hole to out of sight, and until the next page may come. */
const DROP = 0.42;
const SETTLE = 0.22;
const FADE = 0.2;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const smooth = (k: number) => k * k * (3 - 2 * k);

/** Past its limit a coordinate still gives a little, less and less. */
const soften = (value: number, min: number, max: number) => {
  const inside = clamp(value, min, max);
  const over = value - inside;
  return inside + Math.sign(over) * 8 * (1 - Math.exp(-Math.abs(over) / 60));
};

type Point = { x: number; y: number };
type Fall = { at: number; from: Point; lean: number; seconds: number; hop: number; landed: boolean };

/** Runs the scene in the given elements; returns the way to stop it. */
function play(card: HTMLElement, stage: HTMLElement, canvas: HTMLCanvasElement, mark: HTMLElement, href: string) {
  const context = canvas.getContext('2d');
  if (!context) return;

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const contrast = window.matchMedia('(prefers-contrast: more)');

  let width = 0;
  let height = 0;
  /** The stage's height: The hint stands below it. */
  let floor = 0;
  let size = 0;
  let home: Point = { x: 0, y: 0 };
  let hole = { x: 0, y: 0, r: 0 };
  let dark = false;

  // The logo's center, its speed (px/s), and how far the floor is pulled in (0 to 1).
  let at: Point = { x: 0, y: 0 };
  let speed: Point = { x: 0, y: 0 };
  let pull = 0;
  let pullSpeed = 0;
  let lift = 0;
  /** Seconds since the logo went in, for the ring that runs out over the floor. */
  let wave = Infinity;

  let grab: { id: number; start: Point; offset: Point; last: Point; time: number; moved: boolean } | null = null;
  let fall: Fall | null = null;
  let dragged = false;
  let touched = false;
  let onScreen = false;
  let frame = 0;
  let before = 0;
  let leaving: ReturnType<typeof setTimeout> | undefined;
  let hint: ReturnType<typeof setTimeout> | undefined;

  /** A point of the floor on the screen: `u` to the right of the hole, `v` toward the reader, `down` below it. */
  const project = (u: number, v: number, down: number) => {
    const scale = (hole.r * 8) / (hole.r * 8 - v);
    return { x: hole.x + u * scale, y: hole.y + (v * TILT + down) * scale, scale };
  };

  /** How deep the rim lies under the floor around it. */
  const depth = () => hole.r * (0.2 + 0.12 * pull);

  const rim = (from = 0, to = Math.PI * 2, r = hole.r, down = depth()) =>
    Array.from({ length: 73 }, (_, i) => {
      const angle = from + ((to - from) * i) / 72;
      return project(Math.cos(angle) * r, Math.sin(angle) * r, down);
    });

  const trace = (points: Point[]) => {
    context.beginPath();
    points.forEach(({ x, y }, i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
  };

  /** From 0, far from the hole, to 1, over it. */
  const nearness = ({ x, y }: Point) => {
    const distance = Math.hypot(x - hole.x, (y - hole.y) / 0.8);
    return smooth(clamp(1 - (distance - hole.r * 0.5) / (hole.r * 1.9), 0, 1));
  };

  /** Whether the logo's center is over the hole, with some mercy above and below its flat shape. */
  const isOver = ({ x, y }: Point) =>
    ((x - hole.x) / hole.r) ** 2 + ((y - hole.y) / (hole.r * TILT + size * 0.5)) ** 2 < 1;

  const drawFloor = (ink: string, strength: number) => {
    const { r } = hole;
    const lip = depth();
    const step = Math.max(12, r * 0.23);
    const pinch = r * (0.42 + 0.2 * pull);
    const reach = Math.max(width, height) * 0.95;

    context.fillStyle = ink;
    for (let row = -60; row < 40; row++) {
      const v = (row + 0.5) * step;
      if (v > r * 5) break;
      const flat = project(0, v, 0);
      if (flat.y < -10 || flat.y > floor + 40) continue;
      const columns = Math.ceil(Math.max(hole.x, width - hole.x) / (step * flat.scale)) + 2;

      for (let column = -columns; column < columns; column++) {
        const u = (column + 0.5) * step;
        const far = Math.hypot(u, v);
        const bend = Math.exp(-Math.max(0, far - r) / (r * 0.75));
        // Every point slides toward the hole and down its side, the closer the more.
        let near = far - pinch * bend;
        if (near < r * 1.03) continue;
        let glow = 0;
        if (wave < 1) {
          const front = Math.exp(-(((far - r - wave * r * 5) / (r * 0.45)) ** 2)) * (1 - wave);
          near += front * r * 0.12;
          glow = front;
        }
        const point = project((u * near) / far, (v * near) / far, lip * bend);
        const x = point.x / width;
        // Fades out toward the card's edges and the distance, so the floor has no border.
        const edge = smooth(clamp(Math.min(x, 1 - x) * 7, 0, 1)) * smooth(clamp(point.y / (floor * 0.5), 0, 1));
        const foot = smooth(clamp((floor + 4 - point.y) / (floor * 0.22), 0, 1));
        const alpha =
          strength * edge * foot * (0.45 + 0.55 * bend) * clamp(1.15 - far / reach, 0, 1) + glow * 0.35 * edge * foot;
        if (alpha < 0.015) continue;
        context.globalAlpha = Math.min(1, alpha);
        context.beginPath();
        context.arc(point.x, point.y, clamp(1.15 * point.scale + glow * 0.6, 0.6, 2), 0, Math.PI * 2);
        context.fill();
      }
    }
    context.globalAlpha = 1;
  };

  const drawHole = () => {
    const { r } = hole;
    const lip = depth();
    const edge = rim();
    const top = Math.min(...edge.map(({ y }) => y));
    const bottom = Math.max(...edge.map(({ y }) => y));

    context.save();
    trace(edge);
    context.closePath();
    context.clip();
    // The far wall catches some light and loses it on the way down.
    const wall = context.createLinearGradient(0, top, 0, bottom);
    wall.addColorStop(0, dark ? '#3a3a3c' : '#6e6e73');
    wall.addColorStop(0.3, dark ? '#1a1a1c' : '#2c2c2e');
    wall.addColorStop(0.7, dark ? '#050505' : '#0b0b0c');
    wall.addColorStop(1, '#000');
    context.fillStyle = wall;
    context.fillRect(hole.x - r * 1.5, top, r * 3, bottom - top);

    // The floor's points go on down the wall.
    context.fillStyle = '#fff';
    for (let ring = 1; ring < 6; ring++) {
      const shrink = 1 - ring * 0.035;
      for (let i = 0; i < 28; i++) {
        const angle = Math.PI + ((i + 0.5) / 28) * Math.PI;
        const point = project(Math.cos(angle) * r * shrink, Math.sin(angle) * r * shrink, lip + ring * r * 0.13);
        context.globalAlpha = 0.42 * (1 - ring / 6) * Math.sin(angle - Math.PI) ** 0.5;
        context.beginPath();
        context.arc(point.x, point.y, 0.9, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.restore();

    // Light on the rim: brightest on the lip in front, soft around it.
    const bright = 0.75 + 0.25 * pull;
    const light = context.createLinearGradient(0, top, 0, bottom);
    const line = (alpha: number) => `rgb(255 255 255 / ${alpha * bright})`;
    light.addColorStop(0, line(dark ? 0.3 : 0.5));
    light.addColorStop(0.45, line(dark ? 0.22 : 0.6));
    light.addColorStop(1, line(dark ? 0.85 : 1));
    trace(edge);
    context.closePath();
    context.strokeStyle = light;
    context.lineJoin = 'round';
    // Thin layers over one another, as one wide line would show its edges.
    context.globalAlpha = dark ? 0.045 : 0.13;
    for (let wide = 9; wide > 1.5; wide -= 1.5) {
      context.lineWidth = wide;
      context.stroke();
    }
    context.globalAlpha = 1;
    context.lineWidth = contrast.matches ? 2.5 : 1.5;
    context.stroke();
  };

  /** A soft round spot on the floor: the shade in the funnel, and the logo's shadow. */
  const drawSpot = (x: number, y: number, rx: number, ry: number, stops: [number, string][]) => {
    context.save();
    context.translate(x, y);
    context.scale(1, ry / rx);
    const spot = context.createRadialGradient(0, 0, 0, 0, 0, rx);
    stops.forEach(([offset, color]) => spot.addColorStop(offset, color));
    context.fillStyle = spot;
    context.fillRect(-rx, -rx, rx * 2, rx * 2);
    context.restore();
  };

  const draw = () => {
    if (!width || !size) return;
    context.clearRect(0, 0, width, height);
    const { r } = hole;

    const shade = dark ? 0.55 : 0.2 + 0.08 * pull;
    drawSpot(hole.x, hole.y + depth(), r * 2.1, r * 2.1 * TILT, [
      [0, `rgb(0 0 0 / ${shade})`],
      [0.46, `rgb(0 0 0 / ${shade})`],
      [0.56, `rgb(0 0 0 / ${shade * 0.6})`],
      [0.68, `rgb(0 0 0 / ${shade * 0.29})`],
      [0.82, `rgb(0 0 0 / ${shade * 0.09})`],
      [1, 'rgb(0 0 0 / 0)'],
    ]);
    drawFloor(dark ? '#fff' : '#000', (dark ? 0.5 : 0.42) * (contrast.matches ? 1.6 : 1));

    if (!fall) {
      // Nothing for a shadow to fall on over the hole itself.
      const ground = 1 - smooth(clamp(nearness(at) * 1.4 - 0.2, 0, 1));
      const spread = size * (0.62 + 0.12 * lift);
      const strength = (dark ? 0.7 : 0.26) * (1 - 0.35 * lift) * ground;
      drawSpot(at.x, at.y + size * (0.56 + 0.16 * lift), spread, spread * 0.32, [
        [0, `rgb(0 0 0 / ${strength})`],
        [0.5, `rgb(0 0 0 / ${strength * 0.45})`],
        [1, 'rgb(0 0 0 / 0)'],
      ]);
    }
    drawHole();
  };

  /** Puts the logo at `point`, seen from where the page laid it out. */
  const place = (point: Point, angle = 0, scale = 1) => {
    mark.style.transform = `translate3d(${point.x - home.x}px, ${point.y - home.y}px, 0) rotate(${angle}deg) scale(${scale})`;
  };

  /** How the logo stands at `at`: tipped toward the hole, and drawn in a little. */
  const pose = () => {
    const near = still.matches ? 0 : nearness(at);
    return {
      angle: near * 20 * clamp((hole.x - at.x) / (hole.r * 0.9), -1, 1),
      scale: 1 + (still.matches ? 0 : 0.05 * lift) - 0.12 * near * near,
    };
  };

  const show = () => {
    const { angle, scale } = pose();
    place(at, angle, scale);
    draw();
  };

  const rest = () => {
    at = { ...home };
    speed = { x: 0, y: 0 };
    pull = pullSpeed = lift = 0;
    wave = Infinity;
  };

  /** Back at its place after the page didn't change, fading in. */
  const comeBack = () => {
    fall = null;
    rest();
    stage.style.clipPath = '';
    mark.style.transition = 'opacity 300ms ease-out';
    mark.style.opacity = '';
    show();
  };

  // The visit ends a moment before the new page stands; still here later, it has failed.
  const leave = () =>
    router.visit(href, {
      onFinish: () => {
        if (mark.isConnected) leaving = setTimeout(comeBack, 1500);
      },
    });

  const step = (time: number) => {
    const dt = before ? Math.min(0.032, (time - before) / 1000) : 0.016;
    before = time;

    if (fall) {
      fall.at += dt;
      const over = { x: hole.x, y: hole.y + depth() - size * 0.62 };
      const k = clamp(fall.at / fall.seconds, 0, 1);

      if (k < 1) {
        // First over the middle of the hole, in a small arc.
        const glide = smooth(k);
        place(
          {
            x: fall.from.x + (over.x - fall.from.x) * glide,
            y: fall.from.y + (over.y - fall.from.y) * glide - Math.sin(Math.PI * k) * fall.hop,
          },
          fall.lean + (6 - fall.lean) * glide,
          1 - 0.12 * glide,
        );
      } else {
        // Then down, as things fall: slow at first. What passes the front lip is behind it.
        const down = clamp((fall.at - fall.seconds) / DROP, 0, 1);
        if (!stage.style.clipPath) {
          const lip = rim(0, Math.PI).map(({ x, y }) => `${x.toFixed(1)}px ${y.toFixed(1)}px`);
          const y = `${(hole.y + depth()).toFixed(1)}px`;
          stage.style.clipPath = `polygon(-50px -50px, ${width + 50}px -50px, ${width + 50}px ${y}, ${lip.join(', ')}, -50px ${y})`;
        }
        const scale = 0.88 - 0.34 * down;
        const way = hole.r * TILT * 1.25 + size * 0.62 + size * 0.3;
        place({ x: over.x, y: over.y + way * down * down }, 6 + 26 * down * down, scale);
        mark.style.opacity = String(1 - smooth(clamp((down - 0.7) / 0.3, 0, 1)));
        if (down === 1 && !fall.landed) {
          fall.landed = true;
          wave = 0;
          pullSpeed = -6;
          playSound('thud');
        }
      }
    } else if (!grab) {
      // A spring home, in small steps so it stays true at any frame rate.
      for (let left = dt; left > 0; left -= 0.004) {
        const s = Math.min(left, 0.004);
        speed.x += ((home.x - at.x) * 190 - speed.x * 17) * s;
        speed.y += ((home.y - at.y) * 190 - speed.y * 17) * s;
        at.x += speed.x * s;
        at.y += speed.y * s;
      }
    }

    // The floor gives way and comes back with a little swing.
    const target = fall ? (fall.landed ? 0 : 1) : nearness(at);
    for (let left = dt; left > 0; left -= 0.004) {
      const s = Math.min(left, 0.004);
      pullSpeed += ((target - pull) * 160 - pullSpeed * 16) * s;
      pull += pullSpeed * s;
    }
    lift += ((grab?.moved ? 1 : 0) - lift) * (1 - Math.exp(-dt * 14));
    if (wave < 1) wave += dt * 1.6;

    const quiet = Math.abs(target - pull) < 0.002 && Math.abs(pullSpeed) < 0.02 && !(wave < 1);
    const settled =
      quiet &&
      (fall
        ? fall.landed
        : grab?.moved
          ? lift > 0.995
          : lift < 0.005 && Math.hypot(at.x - home.x, at.y - home.y) < 0.1 && Math.hypot(speed.x, speed.y) < 2);

    if (settled && !fall && !grab) rest();
    if (fall) draw();
    else show();
    frame = settled ? 0 : requestAnimationFrame(step);
  };

  const start = () => {
    if (frame || still.matches) return;
    before = 0;
    frame = requestAnimationFrame(step);
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  const drop = () => {
    if (fall) return;
    clearTimeout(hint);
    const { angle } = pose();
    const distance = Math.hypot(at.x - hole.x, at.y - hole.y);
    const seconds = 0.2 + distance / 1000;
    fall = { at: 0, from: { ...at }, lean: angle, seconds, hop: Math.min(40, 6 + distance * 0.12), landed: false };
    mark.style.transition = 'none';

    if (still.matches) {
      mark.style.transition = `opacity ${FADE}s ease-out`;
      mark.style.opacity = '0';
      draw();
      leaving = setTimeout(leave, FADE * 1000 + 50);
      return;
    }
    leaving = setTimeout(leave, (seconds + DROP + SETTLE) * 1000);
    start();
  };

  const onDown = (event: PointerEvent) => {
    if (fall || grab || event.button !== 0) return;
    clearTimeout(hint);
    touched = true;
    dragged = false;
    speed = { x: 0, y: 0 }; // Caught on its way home, it stays where it is.
    mark.setPointerCapture(event.pointerId);
    const start = { x: event.clientX, y: event.clientY };
    grab = {
      id: event.pointerId,
      start,
      offset: { x: at.x - start.x, y: at.y - start.y },
      last: start,
      time: event.timeStamp,
      moved: false,
    };
  };

  const onMove = (event: PointerEvent) => {
    if (!grab || event.pointerId !== grab.id) return;
    const { clientX: x, clientY: y } = event;
    if (!grab.moved) {
      if (Math.hypot(x - grab.start.x, y - grab.start.y) < DRAG_THRESHOLD) return;
      grab.moved = dragged = true;
      mark.dataset.dragging = '';
    }

    const seconds = Math.max(0.004, (event.timeStamp - grab.time) / 1000);
    speed = {
      x: speed.x * 0.4 + ((x - grab.last.x) / seconds) * 0.6,
      y: speed.y * 0.4 + ((y - grab.last.y) / seconds) * 0.6,
    };
    grab.last = { x, y };
    grab.time = event.timeStamp;

    const room = size / 2 + EDGE;
    at = {
      x: soften(x + grab.offset.x, room, width - room),
      y: soften(y + grab.offset.y, room, height - room),
    };
    if (still.matches) {
      show();
      return;
    }
    // Close to the hole the logo runs a little ahead of the hand.
    const draws = nearness(at) ** 2 * 0.3;
    at = { x: at.x + (hole.x - at.x) * draws, y: at.y + (hole.y - at.y) * draws };
    start();
  };

  const onUp = (event: PointerEvent) => {
    if (!grab || event.pointerId !== grab.id) return;
    const { moved, time } = grab;
    grab = null;
    delete mark.dataset.dragging;
    if (!moved) return start();

    if (event.type === 'pointerup' && isOver(at)) return drop();
    if (still.matches) return comeBack();
    // It keeps the hand's speed, unless the hand had stopped.
    const fastest = event.timeStamp - time > 80 ? 0 : 900;
    speed = { x: clamp(speed.x, -fastest, fastest), y: clamp(speed.y, -fastest, fastest) };
    start();
  };

  const onClick = (event: MouseEvent) => {
    // Opening it in a new tab stays the browser's business.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // A drag with the mouse ends in a click as well; Enter comes without a press.
    if (dragged && event.detail > 0) {
      dragged = false;
      return;
    }
    drop();
  };

  // A long press on a link opens a menu on phones, in the middle of the drag.
  const onMenu = (event: Event) => grab && event.preventDefault();
  const onDragStart = (event: Event) => event.preventDefault();

  const measure = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const moved = { x: at.x - home.x, y: at.y - home.y };
    width = card.clientWidth;
    height = card.clientHeight;
    size = mark.offsetWidth;
    home = { x: mark.offsetLeft + size / 2, y: mark.offsetTop + size / 2 };
    floor = stage.clientHeight;
    hole = {
      x: width * HOLE.x,
      y: floor * HOLE.y,
      r: clamp(Math.min(width * 0.16, floor * 0.3), 40, 96),
    };
    at = { x: home.x + moved.x, y: home.y + moved.y };
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const dress = () => {
    dark = document.documentElement.classList.contains('dark');
    draw();
  };

  const fit = () => {
    measure();
    if (fall) draw();
    else show();
    canvas.style.opacity = '1';
  };

  const box = new ResizeObserver(fit);
  box.observe(card);
  box.observe(stage);

  // A window moved to a sharper screen keeps its size. The query only knows the density it
  // was made for, so each change asks for a new one.
  let density: MediaQueryList | undefined;
  const watchDensity = () => {
    density?.removeEventListener('change', onDensity);
    density = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    density.addEventListener('change', onDensity);
  };
  const onDensity = () => {
    fit();
    watchDensity();
  };
  watchDensity();

  const view = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      clearTimeout(hint);
      if (!onScreen) {
        if (fall || grab) return;
        stop();
        rest();
        show();
        return;
      }
      // Once in view the logo stirs toward the hole, to show that it can be moved.
      if (touched || still.matches) return;
      hint = setTimeout(() => {
        touched = true;
        const distance = Math.hypot(hole.x - home.x, hole.y - home.y) || 1;
        const push = Math.min(520, distance * 2.4);
        speed = { x: ((hole.x - home.x) / distance) * push, y: ((hole.y - home.y) / distance) * push };
        start();
      }, 900);
    },
    { threshold: 0.5 },
  );
  view.observe(card);

  // The canvas can't follow the theme by itself.
  const theme = new MutationObserver(dress);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  dark = document.documentElement.classList.contains('dark');
  contrast.addEventListener('change', draw);

  mark.addEventListener('pointerdown', onDown);
  mark.addEventListener('pointermove', onMove);
  mark.addEventListener('pointerup', onUp);
  mark.addEventListener('pointercancel', onUp);
  mark.addEventListener('lostpointercapture', onUp);
  mark.addEventListener('click', onClick);
  mark.addEventListener('contextmenu', onMenu);
  mark.addEventListener('dragstart', onDragStart);

  return () => {
    stop();
    clearTimeout(leaving);
    clearTimeout(hint);
    box.disconnect();
    view.disconnect();
    theme.disconnect();
    contrast.removeEventListener('change', draw);
    density?.removeEventListener('change', onDensity);
    mark.removeEventListener('pointerdown', onDown);
    mark.removeEventListener('pointermove', onMove);
    mark.removeEventListener('pointerup', onUp);
    mark.removeEventListener('pointercancel', onUp);
    mark.removeEventListener('lostpointercapture', onUp);
    mark.removeEventListener('click', onClick);
    mark.removeEventListener('contextmenu', onMenu);
    mark.removeEventListener('dragstart', onDragStart);
  };
}

export function HoleGame({
  href,
  label,
  hint,
  className,
}: {
  href: string;
  /** What the logo does, for those who don't see the scene. */
  label: string;
  hint: string;
  className?: string;
}) {
  const card = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const mark = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!card.current || !stage.current || !canvas.current || !mark.current) return;
    return play(card.current, stage.current, canvas.current, mark.current, href);
  }, [href]);

  return (
    <div
      ref={card}
      className={cn('card relative isolate flex min-h-[220px] flex-col overflow-hidden select-none', className)}
    >
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 size-full opacity-0 transition-opacity duration-500"
      />
      <div ref={stage} className="relative z-10 min-h-[160px] flex-1">
        <a
          ref={mark}
          href={href}
          aria-label={label}
          draggable={false}
          className="focus-visible:ring-ring focus-visible:ring-offset-surface absolute top-[41%] left-[20%] -mt-[26px] -ml-[26px] block cursor-grab touch-none rounded-[28%] outline-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-offset-3 data-dragging:cursor-grabbing lg:-mt-8 lg:-ml-8"
        >
          {/* A fine light edge, so the dark square stays a shape of its own over the dark hole. */}
          <BrandMark className="size-[52px] text-[20px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16)] lg:size-16 lg:text-2xl" />
        </a>
      </div>
      <p className="text-muted-foreground px-gutter pb-gutter text-center text-sm/5 text-balance">{hint}</p>
    </div>
  );
}
