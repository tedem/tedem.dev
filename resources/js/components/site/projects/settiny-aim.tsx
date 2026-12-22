import { useMessages, LOCALES, useLocale } from '@/i18n';
import { cn } from '@/lib/utils';
import { Slider } from '@/ui/slider';
import { type PointerEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';

/*
 * What a sensitivity means, played out on Settiny's card and at the top of its story: what a player sees while the mouse
 * moves. The view turns as far as CS2 would turn it for that many centimeters, so a low
 * sensitivity takes swipe after swipe and a high one hardly any hand. It aims by itself from
 * target to target; a mouse over it takes over. Fills the positioned box it is put in, with
 * its controls on that box's `shelf`. Runs only while on screen, and stands still for those
 * who prefer less motion.
 */

/** CS2's degrees per count at sensitivity 1 (its "m_yaw"), for cm/360. */
const CS2_YAW = 0.022;

/** What the two fields take: far beyond any real mouse or player, but still a figure that fits its panel. */
const DPI_RANGE = [1, 100_000] as const;
const SENSITIVITY_RANGE = [0.01, 100] as const;

/** "1,25" or "1.25" -> 1.25; anything that is not a number in the range -> null. */
function parseNumber(value: string, [min, max]: readonly [number, number]) {
  const number = Number(value.trim().replace(',', '.'));
  return number >= min && number <= max ? number : null;
}

/** "1.600" and "1,600" are 1600 here: no mouse has a DPI with three decimals. */
const parseDpi = (value: string) => parseNumber(value.trim().replace(/[.,](?=\d{3}$)/, ''), DPI_RANGE);

/** Centimeters the mouse travels for a full turn in CS2: inches of travel, then centimeters. */
const turnLength = (edpi: number) => (360 / (edpi * CS2_YAW)) * 2.54;

/** The width of the pad the hand moves on, in centimeters: a common large one. */
const PAD = 50;
/** Where the targets stand, in degrees around the player, and how far away. */
const TARGETS = [
  { bearing: 34, distance: 5.2 },
  { bearing: 78, distance: 7.4 },
  { bearing: 131, distance: 4.6 },
  { bearing: 176, distance: 6.6 },
  { bearing: 228, distance: 5.4 },
  { bearing: 281, distance: 7.8 },
  { bearing: 330, distance: 4.8 },
] as const;
/** A target's radius, in the same unit as its distance. */
const SIZE = 0.24;
/** Seconds the aim rests on a target before it is hit, and until a hit one is back. */
const REST = 0.28;
const RETURN = 2.4;

const TONES = ['--settiny-cs', '--settiny-valorant', '--settiny-fortnite'] as const;

const ease = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
/** An angle as the short way round, -180 to 180. */
const around = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180;

/** One stretch of the hand: a swipe, or lifting the mouse to set it back. */
type Move = { from: number; to: number; lifted: boolean; at: number; seconds: number };

function Aim({ cm360, className }: { cm360: number; className: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<HTMLDivElement>(null);
  // Read by the running scene, so that a new value does not start it over.
  const turn = useRef(cm360);
  const redraw = useRef<() => void>(undefined);
  const hand = useRef<{ start: number; pad: number; x: number } | null>(null);
  const pad = useRef(6);

  useEffect(() => {
    turn.current = clamp(cm360, 1.5, 600);
    redraw.current?.();
  }, [cm360]);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    const free = view.current;
    if (!element || !context || !free) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hits = TARGETS.map(() => Infinity); // seconds since each was hit
    let colors = { sage: '', cross: '', tones: ['', '', ''] };
    let width = 0;
    let height = 0;
    let level = 0;
    let yaw = 12;
    let next = 0;
    let move: Move | null = null;
    let rest = 0;
    let frame = 0;
    let last = 0;
    let onScreen = false;

    const dress = () => {
      const style = getComputedStyle(element);
      colors = {
        sage: style.getPropertyValue('--settiny').trim(),
        cross: style.color,
        tones: TONES.map((tone) => style.getPropertyValue(tone).trim()),
      };
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = element.clientWidth;
      height = element.clientHeight;
      // The eye's height on the screen: just under the middle of the part nothing stands on.
      level = free.offsetTop + free.clientHeight * 0.57;
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = () => {
      const x0 = width / 2;
      const focal = clamp(width * 0.8, 260, 760);
      // How far the floor lies below the eye; less on a wide view, where the shelf would hide it.
      const below = Math.min(focal * 0.95, 520);
      context.clearRect(0, 0, width, height);

      // The floor: points on a grid, as far as they can be told apart.
      const angle = (yaw * Math.PI) / 180;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      context.fillStyle = colors.sage;
      for (let i = -13; i <= 13; i++) {
        for (let j = -13; j <= 13; j++) {
          const x = (i + 0.5) * cos - (j + 0.5) * sin;
          const z = (i + 0.5) * sin + (j + 0.5) * cos;
          if (z < 0.9 || z > 13) continue;
          const sx = x0 + (focal * x) / z;
          const sy = level + below / z;
          if (sx < -4 || sx > width + 4 || sy > height) continue;
          context.globalAlpha = 0.75 * (1 - z / 13) ** 0.8;
          context.beginPath();
          context.arc(sx, sy, clamp(8 / z, 0.9, 3.4), 0, Math.PI * 2);
          context.fill();
        }
      }

      // Targets, far to near: a ball in one of the games' tones, or what is left of a hit one.
      TARGETS.map((target, index) => ({ ...target, index }))
        .sort((a, b) => b.distance - a.distance)
        .forEach(({ bearing, distance, index }) => {
          const off = around(bearing - yaw);
          if (Math.abs(off) > 70) return;
          const x = x0 + focal * Math.tan((off * Math.PI) / 180);
          const full = (focal * SIZE) / distance;
          const since = hits[index];
          context.fillStyle = context.strokeStyle = colors.tones[index % 3];

          if (since < 0.6) {
            const k = 1 - (1 - since / 0.6) ** 3;
            context.globalAlpha = 0.9 * (1 - k);
            context.lineWidth = 2;
            context.beginPath();
            context.arc(x, level, full * (1 + 1.5 * k), 0, Math.PI * 2);
            context.stroke();
            for (let s = 0; s < 8; s++) {
              const a = (s / 8) * Math.PI * 2 + index;
              const reach = full * (0.6 + 2.4 * k);
              context.beginPath();
              context.arc(x + Math.cos(a) * reach, level + Math.sin(a) * reach, 2.2 * (1 - k), 0, Math.PI * 2);
              context.fill();
            }
          }

          const grown = since < RETURN ? 0 : ease(clamp((since - RETURN) / 0.5, 0, 1));
          if (grown === 0) return;
          const r = full * grown;
          // Its shadow on the floor, its glow, the ball and the light on it.
          context.globalAlpha = 0.16;
          context.beginPath();
          context.ellipse(x, level + below / distance, r * 0.9, r * 0.22, 0, 0, Math.PI * 2);
          context.fill();
          context.globalAlpha = 0.14;
          context.beginPath();
          context.arc(x, level, r * 1.55, 0, Math.PI * 2);
          context.fill();
          context.globalAlpha = 1;
          context.beginPath();
          context.arc(x, level, r, 0, Math.PI * 2);
          context.fill();
          const shine = context.createRadialGradient(x - r * 0.35, level - r * 0.4, 0, x, level, r);
          shine.addColorStop(0, 'rgba(255,255,255,0.55)');
          shine.addColorStop(0.5, 'rgba(255,255,255,0)');
          shine.addColorStop(1, 'rgba(0,0,0,0.28)');
          context.fillStyle = shine;
          context.fill();
        });

      // The crosshair, large enough to find at once.
      context.strokeStyle = colors.cross;
      context.lineWidth = 2;
      context.globalAlpha = 1;
      context.lineCap = 'butt';
      context.beginPath();
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        context.moveTo(x0 + dx * 6, level + dy * 6);
        context.lineTo(x0 + dx * 16, level + dy * 16);
      }
      context.stroke();
    };

    /** The hand's next stretch towards the next target; lifts the mouse when out of pad. */
    const plan = (): Move | null => {
      const here = pad.current;
      const need = ((((TARGETS[next].bearing - yaw) % 360) + 360) % 360) * (turn.current / 360);
      if (need < 0.01) return null;
      const room = PAD - 3 - here;
      if (room < Math.min(need, 6)) return { from: here, to: 5, lifted: true, at: 0, seconds: 0.5 };
      const swipe = Math.min(need, room);
      return { from: here, to: here + swipe, lifted: false, at: 0, seconds: 0.55 + swipe * 0.012 };
    };

    /** Moves the mouse on the pad; unless it is in the air, the view turns with it. */
    const slide = (to: number, lifted: boolean) => {
      if (!lifted) yaw += ((to - pad.current) / turn.current) * 360;
      pad.current = to;
    };

    const advance = (dt: number) => {
      hits.forEach((_, index) => (hits[index] += dt));

      if (hand.current) {
        move = null;
        slide(pad.current + (hand.current.x - pad.current) * (1 - Math.exp(-dt * 18)), false);
      } else if (move) {
        move.at += dt;
        const k = clamp(move.at / move.seconds, 0, 1);
        slide(mixed(move.from, move.to, ease(k)), move.lifted);
        if (k === 1) move = null;
      } else {
        move = plan();
      }

      // On a target long enough, it is hit, and the hand goes on to the next one round.
      const on = TARGETS.findIndex(
        ({ bearing, distance }, index) =>
          hits[index] > RETURN + 0.5 &&
          Math.abs(around(bearing - yaw)) < (Math.atan(SIZE / distance) * 180) / Math.PI / 1.6,
      );
      const resting = on >= 0 && (hand.current || !move);
      rest = resting ? rest + dt : 0;
      if (resting && rest > (hand.current ? 0.06 : REST)) {
        hits[on] = 0;
        rest = 0;
        next = (on + 1) % TARGETS.length;
      }
      // Whoever let go of it may have left it anywhere: the next one is the nearest to the right.
      if (!hand.current && !move && on < 0) {
        const ahead = TARGETS.map(({ bearing }) => (((bearing - yaw) % 360) + 360) % 360);
        next = ahead.reduce((best, value, index) => (value > 1 && value < ahead[best] ? index : best), next);
      }
    };

    const step = (now: number) => {
      advance(Math.min(0.05, (now - last) / 1000));
      last = now;
      draw();
      frame = requestAnimationFrame(step);
    };

    const start = () => {
      cancelAnimationFrame(frame);
      draw();
      if (!onScreen || still.matches) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };

    dress();
    resize();
    draw();
    redraw.current = draw;

    const size = new ResizeObserver(() => {
      resize();
      draw();
    });
    size.observe(element);
    // Its own size too: the shelf under it grows with the text while the canvas stays as it is.
    size.observe(free);
    const sight = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      start();
    });
    sight.observe(element);
    // The colors are the theme's, which the canvas cannot follow by itself.
    const theme = new MutationObserver(() => {
      dress();
      draw();
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    still.addEventListener('change', start);

    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      sight.disconnect();
      theme.disconnect();
      still.removeEventListener('change', start);
    };
  }, []);

  /** A mouse over the view moves the one on the pad, as far as it goes on the pad's scale. */
  const aim = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    hand.current ??= { start: event.clientX, pad: pad.current, x: pad.current };
    const moved = ((event.clientX - hand.current.start) / event.currentTarget.clientWidth) * PAD;
    hand.current.x = clamp(hand.current.pad + moved, 0, PAD);
  };

  return (
    <div aria-hidden="true" className="flex grow flex-col">
      <canvas ref={canvas} className="absolute inset-0 -z-10 size-full" />
      <div
        ref={view}
        className={cn('relative z-10 grow cursor-crosshair', className)}
        onPointerMove={aim}
        onPointerLeave={() => {
          hand.current = null;
        }}
      />
    </div>
  );
}

const mixed = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * A value to slide or type: the field takes nearly any number, the slider the usual ones.
 * `number` is what the typed `value` means, null when it means nothing.
 */
function Dial({
  label,
  value,
  number,
  onChange,
  min,
  max,
  step,
}: {
  label: string;
  value: string;
  number: number | null;
  onChange: (value: string) => void;
  min: number;
  max: number;
  step: number;
}) {
  const id = useId();
  const locale = useLocale();

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 pointer-coarse:gap-1">
        <label htmlFor={id} className="text-muted-foreground min-w-0 text-xs font-medium">
          {label}
        </label>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={number === null ? true : undefined}
          className="border-input bg-surface/70 focus-visible:ring-ring aria-invalid:border-destructive h-7 w-14 shrink-0 rounded-lg border px-2 text-right text-sm font-medium tabular-nums outline-none focus-visible:ring-2 pointer-coarse:h-11 pointer-coarse:w-16 pointer-coarse:px-1.25 pointer-coarse:text-base"
        />
      </div>
      <Slider
        aria-label={label}
        aria-valuetext={value}
        min={min}
        max={max}
        step={step}
        value={[clamp(number ?? min, min, max)]}
        onValueChange={([next]) =>
          onChange(
            new Intl.NumberFormat(LOCALES[locale].intl, { useGrouping: false, maximumFractionDigits: 2 }).format(next),
          )
        }
        className="text-settiny"
      />
    </div>
  );
}

/**
 * The scene, the two values over it, and the controls; `children` stand on the same shelf.
 * `wide`: at the top of Settiny's story, across the page, where it also says what eDPI is.
 */
export function AimPreview({ children, tools, wide }: { children?: ReactNode; tools: ReactNode; wide?: boolean }) {
  const t = useMessages();
  const copy = t.projects.settiny.calculator;
  const { intl } = LOCALES[useLocale()];
  const [dpi, setDpi] = useState('800');
  const [sensitivity, setSensitivity] = useState(() => new Intl.NumberFormat(intl).format(1.25));

  const dpiValue = parseDpi(dpi);
  const sensitivityValue = parseNumber(sensitivity, SENSITIVITY_RANGE);
  const edpi = dpiValue && sensitivityValue ? dpiValue * sensitivityValue : null;
  const cm360 = edpi ? turnLength(edpi) : null;
  const format = (value: number | null, digits: number) =>
    value === null ? '–' : new Intl.NumberFormat(intl, { maximumFractionDigits: digits }).format(value);

  const Title = wide ? 'h2' : 'h4';
  const figure = cn(
    'text-[min(1.875rem,9vw)]/none font-medium tracking-[-0.04em] tabular-nums',
    wide && 'md:text-5xl/none',
  );
  const name = 'text-muted-foreground text-xs font-medium';

  return (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-[radial-gradient(90%_60%_at_50%_30%,color-mix(in_oklab,var(--settiny)_22%,transparent),transparent),linear-gradient(color-mix(in_oklab,var(--settiny)_9%,var(--surface)),color-mix(in_oklab,var(--settiny)_16%,var(--surface)))]"
      />
      <Aim cm360={cm360 ?? 40} className={wide ? 'min-h-52' : 'min-h-68'} />

      <Title className="sr-only">{copy.title}</Title>
      <dl
        aria-live="polite"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-between p-5 md:p-7 xl:p-8"
      >
        <div className="flex flex-col gap-1.5">
          <dt className={name}>{copy.edpi}</dt>
          <dd className={cn(figure, 'text-settiny')}>{format(edpi, 0)}</dd>
        </div>
        <div className="flex flex-col gap-1.5 text-right">
          <dt className={name}>{copy.cm360}</dt>
          <dd className={figure}>{format(cm360, 1)}</dd>
        </div>
      </dl>

      <div className="shelf z-10 flex flex-col gap-5 px-5 pt-5! pb-5 md:px-7 md:pb-7 xl:px-8 xl:pb-8">
        {/* On the narrowest phones, or with enlarged text, the two values stand one under the other. */}
        <div
          className={cn(
            'grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.125rem),1fr))] gap-x-5 gap-y-2 sm:grid-cols-2',
            wide && 'gap-y-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-x-10',
          )}
        >
          <Dial label={copy.dpi} value={dpi} number={dpiValue} onChange={setDpi} min={200} max={3200} step={50} />
          <Dial
            label={copy.sensitivity}
            value={sensitivity}
            number={sensitivityValue}
            onChange={setSensitivity}
            min={0.1}
            max={5}
            step={0.05}
          />
          <p
            className={cn(
              'text-muted-foreground col-span-full flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs',
              wide && 'text-pretty lg:col-auto lg:flex-col lg:justify-start lg:gap-y-2 lg:text-sm/5',
            )}
          >
            <span>{wide ? copy.text : copy.cm360Help}</span>
            {tools}
          </p>
        </div>
        {children}
      </div>
    </>
  );
}
