import { isMotionStopped, onMotionChange } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { useEffect, useRef } from 'react';

/*
 * The fiber-optic cable of Netwend's overview, as the app draws it while connected (Signal.tsx
 * in tedem/netwend): It comes in from the right in a dark jacket, ends in a metal ferrule, and
 * its glass strands fan out to the left, far ones soft and dim, near ones sharp. Light runs
 * inside the strands and blooms at their tips. On a canvas with additive light, so its box is
 * dark in both themes, like the app's. Draws only while on screen; one still frame for those
 * who prefer less motion.
 */

type Rgb = readonly [number, number, number];

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixRgb = (a: Rgb, b: Rgb, k: number): Rgb => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const css = (c: Rgb, alpha: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp01(alpha)})`;

/** The app's colors: the light of a connection, the glass and its glint, a pulse's hot core. */
const LIGHT: Rgb = [86, 226, 178];
const GLASS: Rgb = [159, 179, 220];
const SHEEN: Rgb = [230, 237, 255];
const CORE: Rgb = [251, 252, 255];

const STRANDS = 44;
/** Points along each strand. */
const STEPS = 44;
/** How far down the box the cable lies: above the middle, clear of what stands on its foot. */
const LEVEL = 0.36;
/** Pulses started per strand per second. */
const RATE = 0.32;
/** A pulse's length, as a share of its strand. */
const TAIL = 0.14;

/** A fixed pseudo-random number in [0, 1) for each seed. */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Strands sorted far to near, so near ones are drawn over far ones: depth (0 far, 1 near),
 * where each leaves the ferrule (-1 to 1 across its face), its tip as shares of the box, and
 * how far it bows and sways on the way.
 */
const strands = Array.from({ length: STRANDS }, (_, i) => {
  const z = hash(i + 0.5) ** 0.8;
  const spread = hash(i + 20.1) * 2 - 1;
  const reach = 0.16 + 0.46 * hash(i + 41.3);

  return {
    z,
    lane: hash(i + 63.7) * 2 - 1,
    tipX: 0.86 - reach * (0.75 + 0.25 * z) * 1.25,
    tipY: LEVEL + spread * (0.12 + 0.5 * reach),
    bow: (hash(i + 85.9) - 0.5) * 0.25,
    sway: 0.4 + 0.6 * hash(i + 12.3),
  };
}).sort((a, b) => a.z - b.z);

/** Out-of-focus light far behind the strands. */
const bokeh = Array.from({ length: 14 }, (_, i) => ({
  x: 0.06 + 0.8 * hash(i + 200.5),
  y: 0.1 + 0.8 * hash(i + 300.5),
  r: 6 + 12 * hash(i + 400.5),
  a: 0.025 + 0.05 * hash(i + 500.5),
}));

export function FiberCable({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const flash = new Float32Array(STRANDS);
    const paths = strands.map(() => new Float32Array((STEPS + 1) * 2));
    let pulses: { strand: number; at: number; speed: number }[] = [];
    let time = 0;
    let last = 0;
    let frame = 0;
    let width = 0;
    let height = 0;
    let onScreen = false;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = element.clientWidth;
      height = element.clientHeight;
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    /** The ferrule: where the strands leave the cable. */
    const ferrule = () => ({ x: width * 0.86, y: height * LEVEL, r: Math.min(12, height * 0.06) });

    /** Samples every strand as a cubic curve from the ferrule to its tip. */
    const layout = () => {
      const f = ferrule();
      strands.forEach((strand, index) => {
        const sway = Math.sin(time * 0.5 + index * 1.3) * 3 * strand.sway * (0.5 + strand.z);
        const x0 = f.x;
        const y0 = f.y + strand.lane * f.r * 0.7;
        const x3 = strand.tipX * width;
        const y3 = strand.tipY * height + sway;
        // Leaves the ferrule straight, then bends out toward its tip.
        const x1 = x0 - (x0 - x3) * 0.35;
        const x2 = x3 + (x0 - x3) * 0.3;
        const y2 = y3 + strand.bow * height;
        const path = paths[index];
        for (let s = 0; s <= STEPS; s++) {
          const t = s / STEPS;
          const m = 1 - t;
          path[s * 2] = m * m * m * x0 + 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t * x3;
          path[s * 2 + 1] = m * m * m * y0 + 3 * m * m * t * y0 + 3 * m * t * t * y2 + t * t * t * y3;
        }
      });
    };

    const at = (index: number, t: number): [number, number] => {
      const path = paths[index];
      const f = clamp01(t) * STEPS;
      const s = Math.min(STEPS - 1, Math.floor(f));
      const k = f - s;
      return [mix(path[s * 2], path[s * 2 + 2], k), mix(path[s * 2 + 1], path[s * 2 + 3], k)];
    };

    const trace = (index: number, from = 0) => {
      const path = paths[index];
      const a = Math.floor(from * STEPS);
      context.beginPath();
      context.moveTo(path[a * 2], path[a * 2 + 1]);
      for (let s = a + 1; s <= STEPS; s++) context.lineTo(path[s * 2], path[s * 2 + 1]);
    };

    /** A round glow: `stops` as [distance, strength]. */
    const glow = (x: number, y: number, r: number, stops: readonly (readonly [number, number])[]) => {
      const fill = context.createRadialGradient(x, y, 0, x, y, r);
      for (const [stop, alpha] of stops) fill.addColorStop(stop, css(LIGHT, alpha));
      context.fillStyle = fill;
      context.fillRect(x - r, y - r, r * 2, r * 2);
    };

    const spawn = (strand: number, start = 0) =>
      pulses.push({ strand, at: start, speed: (0.3 + 0.2 * hash(strand * 3.1 + time)) * (0.9 + 0.2 * Math.random()) });

    const draw = () => {
      context.clearRect(0, 0, width, height);
      context.lineCap = 'round';
      context.lineJoin = 'round';
      layout();
      const f = ferrule();

      context.globalCompositeOperation = 'lighter';
      for (const spot of bokeh) {
        glow(spot.x * width, spot.y * height + Math.sin(time * 0.2 + spot.r) * 2, spot.r, [
          [0, spot.a],
          [0.7, spot.a * 0.5],
          [1, 0],
        ]);
      }
      context.globalCompositeOperation = 'source-over';

      // The glass: a body, light scattered from inside toward the tip, and a glint along the
      // top edge. Far strands are wider and fainter, as if out of focus.
      strands.forEach(({ z }, index) => {
        const [tx, ty] = at(index, 1);
        const blur = 1 - z;
        trace(index);
        context.strokeStyle = css(GLASS, (0.05 + 0.12 * z) * (1 - 0.4 * blur));
        context.lineWidth = 0.6 + 1.1 * z + 1.6 * blur;
        context.stroke();

        const leak = 0.05 + 0.2 * z;
        const scatter = context.createLinearGradient(f.x, f.y, tx, ty);
        scatter.addColorStop(0, css(LIGHT, 0));
        scatter.addColorStop(0.6, css(LIGHT, leak * 0.25));
        scatter.addColorStop(1, css(LIGHT, leak));
        context.strokeStyle = scatter;
        context.lineWidth = 0.4 + 0.5 * z;
        context.stroke();

        if (z > 0.45) {
          context.save();
          context.translate(0, -0.45 * (0.5 + z));
          trace(index, 0.08);
          context.strokeStyle = css(SHEEN, 0.05 + 0.13 * (z - 0.45));
          context.lineWidth = 0.35;
          context.stroke();
          context.restore();
        }
      });

      context.globalCompositeOperation = 'lighter';

      // Pulses inside the strands: a hot core in a colored bloom.
      for (const pulse of pulses) {
        const { z } = strands[pulse.strand];
        const head = Math.min(pulse.at, 1);
        const tail = Math.max(0, head - TAIL);
        const segments = 10;
        let previous = at(pulse.strand, tail);
        for (let s = 1; s <= segments; s++) {
          const k = s / segments;
          const next = at(pulse.strand, tail + (head - tail) * k);
          const strength = k * k * (0.5 + 0.5 * z) * clamp01(pulse.at * 8);
          context.beginPath();
          context.moveTo(previous[0], previous[1]);
          context.lineTo(next[0], next[1]);
          context.strokeStyle = css(LIGHT, 0.16 * strength);
          context.lineWidth = 4 + 3 * z;
          context.stroke();
          context.strokeStyle = css(mixRgb(LIGHT, CORE, 0.65 * k), 0.95 * strength);
          context.lineWidth = 0.7 + 0.6 * z;
          context.stroke();
          previous = next;
        }
      }

      // Tips: the light leaving each strand, with a soft bloom.
      strands.forEach(({ z }, index) => {
        const [x, y] = at(index, 1);
        const twinkle = 0.85 + 0.15 * Math.sin(time * (1.3 + z) + index * 2.1);
        const lit = (0.18 + 0.55 * z) * twinkle + flash[index];
        glow(x, y, (5 + 9 * z) * (1 + 0.8 * Math.min(1, flash[index])), [
          [0, 0.5 * lit],
          [0.3, 0.18 * lit],
          [1, 0],
        ]);
        context.beginPath();
        context.arc(x, y, 0.6 + 0.9 * z, 0, Math.PI * 2);
        context.fillStyle = css(mixRgb(LIGHT, CORE, 0.75), lit * 1.2);
        context.fill();
      });

      context.globalCompositeOperation = 'source-over';

      // The cable's jacket running off to the right, and its metal ferrule.
      const jacket = context.createLinearGradient(0, f.y - f.r * 1.5, 0, f.y + f.r * 1.5);
      jacket.addColorStop(0, '#1d2638');
      jacket.addColorStop(0.3, '#2a3550');
      jacket.addColorStop(0.55, '#131a28');
      jacket.addColorStop(1, '#080b12');
      context.fillStyle = jacket;
      context.fillRect(f.x + 7, f.y - f.r * 1.25, width - f.x, f.r * 2.5);
      const metal = context.createLinearGradient(0, f.y - f.r, 0, f.y + f.r);
      metal.addColorStop(0, '#5d6a86');
      metal.addColorStop(0.28, '#c9d3ea');
      metal.addColorStop(0.5, '#6f7c99');
      metal.addColorStop(1, '#2a3246');
      context.fillStyle = metal;
      context.beginPath();
      context.roundRect(f.x - 2, f.y - f.r, 11, f.r * 2, 2);
      context.fill();
      // The ferrule's face, lit faintly by the light going in.
      context.globalCompositeOperation = 'lighter';
      glow(f.x - 2, f.y, f.r * 2.2, [
        [0, 0.35],
        [1, 0],
      ]);
      context.globalCompositeOperation = 'source-over';
    };

    const advance = (dt: number) => {
      time += dt;
      for (let i = 0; i < STRANDS; i++) {
        flash[i] *= Math.exp(-dt * 3);
        if (Math.random() < RATE * dt) spawn(i);
      }
      for (const pulse of pulses) {
        const before = pulse.at;
        pulse.at += pulse.speed * dt;
        if (before < 1 && pulse.at >= 1) flash[pulse.strand] = Math.min(1.6, flash[pulse.strand] + 1.1);
      }
      pulses = pulses.filter((pulse) => pulse.at < 1 + TAIL);
    };

    const step = (now: number) => {
      advance(Math.min(0.05, (now - last) / 1000));
      last = now;
      draw();
      frame = requestAnimationFrame(step);
    };

    /** Runs while on screen (a hidden tab gets no frames); else, or with less motion, stands still. */
    const start = () => {
      cancelAnimationFrame(frame);
      draw();
      if (!onScreen || still.matches || isMotionStopped()) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };

    resize();
    // Begin mid-flow rather than with dark strands.
    for (let i = 0; i < 60; i++) advance(0.05);
    draw();

    const size = new ResizeObserver(() => {
      resize();
      draw();
    });
    size.observe(element);
    const view = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      start();
    });
    view.observe(element);
    still.addEventListener('change', start);
    const unsubscribe = onMotionChange(start);

    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      view.disconnect();
      still.removeEventListener('change', start);
      unsubscribe();
    };
  }, []);

  return (
    <div aria-hidden="true" className={cn('bg-[#0d121b]', className)}>
      <canvas ref={canvas} className="absolute inset-0 size-full" />
    </div>
  );
}
