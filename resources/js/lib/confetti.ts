/** The colors of the ring around the logo when there is a new status. */
const COLORS = ['#22c55e', '#3b82f6', '#a855f7', '#f59e0b'];

const PIECES_PER_SIDE = 80;
/** Pixels per second squared. */
const GRAVITY = 1100;
const LIFE_SECONDS = 4;

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  color: string;
};

const between = (min: number, max: number) => min + Math.random() * (max - min);

/** Square pieces shot from one bottom corner of the screen towards its middle. */
function burst(width: number, height: number, side: 'left' | 'right'): Piece[] {
  const direction = side === 'left' ? 1 : -1;

  return Array.from({ length: PIECES_PER_SIDE }, (_, index) => ({
    x: side === 'left' ? 0 : width,
    y: height,
    vx: direction * between(0.1, 1) * Math.min(width, 1200) * 0.6,
    // Fast enough for the highest pieces to come near the top of any screen.
    vy: -Math.sqrt(2 * GRAVITY * height) * between(0.55, 1),
    size: between(6, 12),
    angle: between(0, Math.PI * 2),
    spin: between(-8, 8),
    color: COLORS[index % COLORS.length],
  }));
}

let running: (() => void) | null = null;

/**
 * Two bursts of confetti over the whole page, on a canvas that lets clicks through and is
 * removed once the pieces have fallen. A new call replaces the one still falling. Does
 * nothing for those who prefer less motion. Returns a function that stops it.
 */
export function launchConfetti() {
  running?.();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return () => {};

  const width = window.innerWidth;
  const height = window.innerHeight;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60';
  context.scale(ratio, ratio);
  document.body.append(canvas);

  const pieces = [...burst(width, height, 'left'), ...burst(width, height, 'right')];
  let frame = 0;
  let last = performance.now();
  let age = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    canvas.remove();
    if (running === stop) running = null;
  };

  const draw = (now: number) => {
    // Capped, so a tab that was in the background carries on where it stopped.
    const step = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    age += step;
    context.clearRect(0, 0, width, height);
    if (age >= LIFE_SECONDS) return stop();

    context.globalAlpha = Math.min(1, LIFE_SECONDS - age);
    for (const piece of pieces) {
      piece.vy += GRAVITY * step;
      piece.x += piece.vx * step;
      piece.y += piece.vy * step;
      piece.angle += piece.spin * step;

      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.angle);
      // Squashed as it turns, like a flat piece of paper.
      context.scale(1, Math.cos(piece.angle * 1.7));
      context.fillStyle = piece.color;
      context.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size);
      context.restore();
    }
    frame = requestAnimationFrame(draw);
  };

  running = stop;
  frame = requestAnimationFrame(draw);

  return stop;
}
