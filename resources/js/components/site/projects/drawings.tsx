import type { FeaturedProjectKey } from '@/content/projects';
import { cn } from '@/lib/utils';
import type { CSSProperties, ReactNode } from 'react';

/*
 * Line drawings of the products: one idea each, in one color, with room around it. Decorative:
 * the text next to them says it in words. On /projects they stand over what there is to go on,
 * for the products without a live scene of their own, and each moves a little, slowly
 * (`drawing-*` in app.css); those who prefer less motion see it still. On the home page's cards
 * (components/site/home/product-picture.tsx) all of them draw themselves once and then rest.
 *
 * All are 600 by 200 and cropped at the sides on phones, so what matters is between 120 and 480.
 */

/** A line that draws itself on the home page (`drawing-once` in app.css), `at` ms after the first. */
const line = (at = 0) => ({ 'data-line': '', pathLength: 1, style: { '--at': `${at}ms` } as CSSProperties });

/** What fades in there instead: fills, dots and dashed lines. */
const fade = (at = 0) => ({ 'data-fade': '', style: { '--at': `${at}ms` } as CSSProperties });

const hair = 'color-mix(in oklab, var(--foreground) 16%, transparent)';

/** Settiny: the aim on its way from one target to the next, the crosshair on the one it has reached. */
function Aim() {
  return (
    <>
      <path d="M60 100H222M378 100H540" stroke={hair} {...fade()} />
      <circle cx="300" cy="100" r="70" stroke={hair} strokeDasharray="2 7" strokeWidth="1.5" {...fade(200)} />
      <path d="M150 142C186 150 214 128 246 112" strokeWidth="2" {...line()} />
      <path d="M354 86C388 68 414 54 444 56" strokeDasharray="2 7" strokeWidth="2" opacity="0.5" {...fade(1000)} />
      <circle cx="150" cy="142" r="5" fill="currentColor" stroke="none" opacity="0.45" {...fade(100)} />
      <circle cx="454" cy="57" r="10" fill="currentColor" fillOpacity="0.16" strokeOpacity="0.55" {...line(900)} />
      <circle cx="300" cy="100" r="42" fill="currentColor" fillOpacity="0.12" strokeOpacity="0.55" {...line(400)} />
      <path d="M300 48V84M300 116V152M248 100H284M316 100H352" strokeWidth="3" {...line(600)} />
      <circle
        cx="300"
        cy="100"
        r="5"
        fill="currentColor"
        stroke="none"
        className="origin-center [transform-box:fill-box] motion-safe:animate-[drawing-ring_3s_ease-out_infinite]"
        {...fade(900)}
      />
      <circle cx="300" cy="100" r="4" fill="currentColor" stroke="none" {...fade(900)} />
    </>
  );
}

/** Defter: the books as one line, up to today, and where it is heading. */
function Ledger() {
  return (
    <>
      <defs>
        <linearGradient id="ledger-fill" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity="0.2" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g {...fade()}>
        {Array.from({ length: 13 }, (_, month) => (
          <path key={month} d={`M${60 + month * 40} 164v${month % 3 ? 4 : 8}`} stroke={hair} />
        ))}
      </g>
      <path
        d="M60 146C110 146 130 118 180 122S250 92 300 100 370 58 420 60V164H60Z"
        fill="url(#ledger-fill)"
        stroke="none"
        {...fade(600)}
      />
      <path d="M60 146C110 146 130 118 180 122S250 92 300 100 370 58 420 60" strokeWidth="2" {...line()} />
      <path d="M420 60C460 61 490 42 540 36" strokeDasharray="2 7" strokeWidth="2" opacity="0.5" {...fade(1000)} />
      <path d="M420 72V164" stroke={hair} {...fade(900)} />
      <circle
        cx="420"
        cy="60"
        r="6"
        stroke="none"
        fill="currentColor"
        className="origin-center [transform-box:fill-box] motion-safe:animate-[drawing-ring_3s_ease-out_infinite]"
        {...fade(900)}
      />
      <circle cx="420" cy="60" r="5" stroke="none" fill="currentColor" {...fade(900)} />
    </>
  );
}

/** Alpine: the two peaks of its logo, under a sun that wanes to a moon, as it has both modes. */
function Peaks() {
  return (
    <>
      <defs>
        <linearGradient id="peaks-fill" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="peaks-ground" x1="60" x2="540" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.5" stopColor="currentColor" stopOpacity="0.5" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <mask id="peaks-moon">
          <rect x="400" y="20" width="80" height="80" fill="#fff" />
          <circle
            cx="450"
            cy="46"
            r="15"
            fill="#000"
            className="motion-safe:animate-[drawing-wane_12s_ease-in-out_infinite_alternate]"
          />
        </mask>
      </defs>
      <path d="M316 122.4L365 84 470 170" opacity="0.5" {...line(350)} />
      <path d="M140 170L250 48 360 170Z" fill="url(#peaks-fill)" stroke="none" {...fade(600)} />
      <path d="M140 170L250 48 360 170" strokeWidth="2" {...line()} />
      <path d="M221.2 80L237 72 250 86 264 72 278.9 80" {...line(500)} />
      <path d="M60 170H540" stroke="url(#peaks-ground)" {...fade()} />
      <circle cx="438" cy="54" r="15" fill="currentColor" stroke="none" mask="url(#peaks-moon)" {...fade(900)} />
    </>
  );
}

/** Verim: fields from above, with the one looked at lit, its rows and its place on the map. */
function Fields() {
  return (
    <>
      <defs>
        <radialGradient id="fields-fade" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.35" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="fields-mask">
          <rect width="600" height="200" fill="url(#fields-fade)" />
        </mask>
      </defs>
      <g stroke={hair} mask="url(#fields-mask)" {...fade()}>
        <path d="M-10 62L140 44 262 58 410 34 610 56M-10 142L130 128 250 146 398 120 610 140" />
        <path d="M120-10L140 44 130 128 150 210M270-10L262 58 250 146 268 210M420-10L410 34 398 120 420 210M520-10L506 44.6 500 129.6 530 210" />
      </g>
      <path d="M262 58L410 34 398 120 250 146Z" fill="currentColor" fillOpacity="0.12" stroke="none" {...fade(200)} />
      <g opacity="0.35">
        {[
          'M259.6 75.6L407.6 51.2',
          'M257.2 93.2L405.2 68.4',
          'M254.8 110.8L402.8 85.6',
          'M252.4 128.4L400.4 102.8',
        ].map((row, index) => (
          <path key={row} d={row} {...line(300 + index * 110)} />
        ))}
      </g>
      <path
        d="M262 58L410 34 398 120 250 146Z"
        strokeWidth="2"
        strokeDasharray="6 5"
        className="motion-safe:animate-[drawing-dash_2.4s_linear_infinite]"
        {...fade(200)}
      />
      <g className="motion-safe:animate-[drawing-bob_3s_ease-in-out_infinite]" {...fade(900)}>
        <path d="M330 92c-9-12-14-18-14-25a14 14 0 0 1 28 0c0 7-5 13-14 25Z" fill="currentColor" stroke="none" />
        <circle cx="330" cy="67" r="5" fill="var(--surface)" stroke="none" />
      </g>
    </>
  );
}

const COLUMNS = 9;
/** The files that do not belong in the archive. */
const CLUTTER = new Set([3, 7, 10, 14, 20, 24]);

/** Zipure: the files in an archive; a line passes over them, and the clutter is gone. */
function Archive() {
  return (
    <>
      {Array.from({ length: COLUMNS * 3 }, (_, index) => {
        const column = index % COLUMNS;
        const box = { x: 145 + column * 36, y: 46 + Math.floor(index / COLUMNS) * 36, width: 22, height: 22, rx: 7 };

        return CLUTTER.has(index) ? (
          <rect
            key={index}
            {...box}
            data-fade=""
            stroke={hair}
            strokeWidth="1.5"
            strokeDasharray="3 3"
            className="origin-center [transform-box:fill-box] motion-safe:animate-[drawing-clear_8s_ease-out_var(--sweep)_infinite_both]"
            // The moment the line gets to it: half of the 8 seconds for its 340 units.
            style={
              {
                '--at': `${column * 70}ms`,
                '--sweep': `${Math.round(((26 + column * 36) / 340) * 4000)}ms`,
              } as CSSProperties
            }
          />
        ) : (
          <rect
            key={index}
            {...box}
            fill="currentColor"
            fillOpacity="0.16"
            strokeOpacity="0.55"
            {...line(column * 70)}
          />
        );
      })}
      <path
        d="M130 30V156"
        strokeWidth="2"
        className="opacity-0 motion-safe:animate-[drawing-sweep_8s_linear_infinite]"
      />
    </>
  );
}

/** Aven: a terminal in its five tones, one half in the light and the other in the dark. */
function Terminal() {
  return (
    <>
      <path
        d="M326 34H396A14 14 0 0 1 410 48V146A14 14 0 0 1 396 160H274Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="none"
        {...fade(500)}
      />
      <path d="M326 34L274 160" opacity="0.35" {...line(400)} />
      <rect x="190" y="34" width="220" height="126" rx="14" strokeWidth="2" {...line()} />
      {[206, 217, 228].map((x) => (
        <circle key={x} cx={x} cy="50" r="2.5" fill={hair} stroke="none" {...fade(500)} />
      ))}
      <g fill="currentColor" stroke="none" {...fade(700)}>
        {[1, 0.75, 0.5, 0.32, 0.18].map((opacity, index) => (
          <rect key={opacity} x={208 + index * 18} y="74" width="18" height="12" opacity={opacity} />
        ))}
        <rect x="208" y="104" width="46" height="6" rx="3" opacity="0.3" />
        <rect x="262" y="104" width="72" height="6" rx="3" opacity="0.3" />
        <rect
          x="226"
          y="127"
          width="8"
          height="15"
          rx="1.5"
          className="motion-safe:animate-[drawing-blink_1.2s_step-end_infinite]"
        />
      </g>
      <path d="M209 129L215 134.5 209 140" strokeWidth="2" {...fade(700)} />
    </>
  );
}

/** How the glass leaves the ferrule and where each strand ends, top to bottom. */
const STRANDS = [
  { from: 91, x: 214, y: 42 },
  { from: 94, x: 168, y: 62 },
  { from: 97, x: 132, y: 86 },
  { from: 100, x: 178, y: 104 },
  { from: 103, x: 140, y: 126 },
  { from: 106, x: 182, y: 146 },
  { from: 109, x: 232, y: 162 },
];
/** The strand the light runs in. */
const LIT = 2;

/** Netwend: its fiber-optic cable, the glass strands fanned out, with the light in one of them. */
function Cable() {
  return (
    <>
      <defs>
        <linearGradient id="cable-fill" x1="410" x2="130" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop stopColor="currentColor" stopOpacity="0.24" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="cable-jacket" x1="430" x2="590" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0.4" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M410 91C330 91 300 42 214 42L168 62 132 86 140 126 182 146 232 162C310 162 330 109 410 109Z"
        fill="url(#cable-fill)"
        stroke="none"
        {...fade(900)}
      />
      {STRANDS.map(({ from, x, y }, index) => {
        const lit = index === LIT;
        const at = Math.abs(index - LIT) * 80;

        return (
          <g key={index} opacity={lit ? 1 : 0.45}>
            <path
              d={`M410 ${from}C330 ${from} ${x + 86} ${y} ${x} ${y}`}
              strokeWidth={lit ? 2 : undefined}
              {...line(200 + at)}
            />
            <circle cx={x} cy={y} r={lit ? 5 : 3} fill="currentColor" stroke="none" {...fade(1000 + at)} />
          </g>
        );
      })}
      <path d="M426 88H590M426 112H590" stroke="url(#cable-jacket)" {...fade()} />
      <rect
        x="410"
        y="84"
        width="16"
        height="32"
        rx="4"
        fill="currentColor"
        fillOpacity="0.16"
        strokeWidth="2"
        {...line()}
      />
    </>
  );
}

/** A point `radius` from the middle of the slice, rounded so that server and browser write the same. */
const onSlice = (radius: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return `${(300 + radius * Math.cos(angle)).toFixed(1)} ${(100 + radius * Math.sin(angle)).toFixed(1)}`;
};

/** The segments of the lemon in its icon, tilted as it is there. */
const SEGMENTS = Array.from({ length: 8 }, (_, index) => {
  const middle = index * 45 - 12.5;
  return `M${onSlice(12, middle)}L${onSlice(42, middle - 17)}A42 42 0 0 1 ${onSlice(42, middle + 17)}Z`;
});

/** Limon: commits on their way through the lemon; past it, each has been checked. */
function Slice() {
  return (
    <>
      <path d="M112 100H138M166 100H190M218 100H240" stroke={hair} strokeWidth="1.5" {...fade()} />
      {[152, 204].map((x) => (
        <circle key={x} cx={x} cy="100" r="11" stroke={hair} strokeWidth="1.5" strokeDasharray="3 3" {...fade()} />
      ))}
      <path d="M358 100H385M407 100H437M459 100H480" strokeWidth="2" {...fade(600)} />
      {[396, 448].map((x, index) => (
        <g key={x}>
          <circle
            cx={x}
            cy="100"
            r="11"
            fill="currentColor"
            fillOpacity="0.16"
            strokeWidth="2"
            {...line(600 + index * 150)}
          />
          <path d={`M${x - 4.5} 100.5l3 3 6-6.5`} strokeWidth="2" {...line(900 + index * 150)} />
        </g>
      ))}
      <circle cx="300" cy="100" r="56" strokeWidth="2" {...line()} />
      {SEGMENTS.map((segment, index) => (
        <path
          key={segment}
          d={segment}
          fill="currentColor"
          fillOpacity="0.16"
          strokeOpacity="0.55"
          {...line(300 + index * 60)}
        />
      ))}
    </>
  );
}

/** Each drawing with its product's color. */
export const DRAWINGS: Record<FeaturedProjectKey, { color: string; draw: () => ReactNode }> = {
  settiny: { color: 'text-settiny', draw: Aim },
  defter: { color: 'text-teal-600 dark:text-teal-400', draw: Ledger },
  alpine: { color: 'text-indigo-500 dark:text-indigo-400', draw: Peaks },
  verim: { color: 'text-emerald-600 dark:text-emerald-400', draw: Fields },
  zipure: { color: 'text-sky-600 dark:text-sky-400', draw: Archive },
  netwend: { color: 'text-[#3f5f94] dark:text-[#8fb0e6]', draw: Cable },
  limon: { color: 'text-[#bd9800] dark:text-yellow-400', draw: Slice },
  aven: { color: 'text-[#057869] dark:text-[#51cab5]', draw: Terminal },
};

/** The sheet every drawing is on, with the family's one line weight. */
export function Sheet({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 600 200"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

/** The product's drawing on /projects. */
export function ProductDrawing({ product }: { product: FeaturedProjectKey }) {
  const { color, draw: Draw } = DRAWINGS[product];

  return (
    <div aria-hidden="true" className={cn('h-44 sm:h-52', color)}>
      {/* A wash of its color from the corner. */}
      <span className="absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_100%_0%,currentColor,transparent)] opacity-10" />
      <Sheet className="size-full">
        <Draw />
      </Sheet>
    </div>
  );
}
