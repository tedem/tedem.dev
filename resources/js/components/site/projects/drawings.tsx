import type { FeaturedProjectKey } from '@/content/projects';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

/*
 * Line drawings for the products without a live scene of their own, over what there is to go on
 * (/projects): one idea each, in one color, with room around it. Decorative: the summary next
 * to them says it in words. Each moves a little, slowly (`drawing-*` in app.css); those who
 * prefer less motion see it still.
 *
 * All are 600 by 200 and cropped at the sides on phones, so what matters is between 120 and 480.
 */

const hair = 'color-mix(in oklab, var(--foreground) 16%, transparent)';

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
      {Array.from({ length: 13 }, (_, month) => (
        <path key={month} d={`M${60 + month * 40} 164v${month % 3 ? 4 : 8}`} stroke={hair} />
      ))}
      <path
        d="M60 146C110 146 130 118 180 122S250 92 300 100 370 58 420 60V164H60Z"
        fill="url(#ledger-fill)"
        stroke="none"
      />
      <path d="M60 146C110 146 130 118 180 122S250 92 300 100 370 58 420 60" strokeWidth="2" />
      <path d="M420 60C460 61 490 42 540 36" strokeDasharray="2 7" strokeWidth="2" opacity="0.5" />
      <path d="M420 72V164" stroke={hair} />
      <circle
        cx="420"
        cy="60"
        r="6"
        stroke="none"
        fill="currentColor"
        className="origin-center [transform-box:fill-box] motion-safe:animate-[drawing-ring_3s_ease-out_infinite]"
      />
      <circle cx="420" cy="60" r="5" stroke="none" fill="currentColor" />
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
      <path d="M316 122.4L365 84 470 170" opacity="0.5" />
      <path d="M140 170L250 48 360 170Z" fill="url(#peaks-fill)" stroke="none" />
      <path d="M140 170L250 48 360 170" strokeWidth="2" />
      <path d="M221.2 80L237 72 250 86 264 72 278.9 80" />
      <path d="M60 170H540" stroke="url(#peaks-ground)" />
      <circle cx="438" cy="54" r="15" fill="currentColor" stroke="none" mask="url(#peaks-moon)" />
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
      <g stroke={hair} mask="url(#fields-mask)">
        <path d="M-10 62L140 44 262 58 410 34 610 56M-10 142L130 128 250 146 398 120 610 140" />
        <path d="M120-10L140 44 130 128 150 210M270-10L262 58 250 146 268 210M420-10L410 34 398 120 420 210M520-10L506 44.6 500 129.6 530 210" />
      </g>
      <path d="M262 58L410 34 398 120 250 146Z" fill="currentColor" fillOpacity="0.12" stroke="none" />
      <path
        d="M259.6 75.6L407.6 51.2M257.2 93.2L405.2 68.4M254.8 110.8L402.8 85.6M252.4 128.4L400.4 102.8"
        opacity="0.35"
      />
      <path
        d="M262 58L410 34 398 120 250 146Z"
        strokeWidth="2"
        strokeDasharray="6 5"
        className="motion-safe:animate-[screen-dash_2.4s_linear_infinite]"
      />
      <g className="motion-safe:animate-[screen-bob_3s_ease-in-out_infinite]">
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
            stroke={hair}
            strokeWidth="1.5"
            strokeDasharray="3 3"
            className="origin-center [transform-box:fill-box] motion-safe:animate-[drawing-clear_8s_ease-out_infinite_both]"
            // The moment the line gets to it: half of the 8 seconds for its 340 units.
            style={{ animationDelay: `${Math.round(((26 + column * 36) / 340) * 4000)}ms` }}
          />
        ) : (
          <rect key={index} {...box} fill="currentColor" fillOpacity="0.16" strokeOpacity="0.55" />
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
      />
      <path d="M326 34L274 160" opacity="0.35" />
      <rect x="190" y="34" width="220" height="126" rx="14" strokeWidth="2" />
      {[206, 217, 228].map((x) => (
        <circle key={x} cx={x} cy="50" r="2.5" fill={hair} stroke="none" />
      ))}
      <g fill="currentColor" stroke="none">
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
      <path d="M209 129L215 134.5 209 140" strokeWidth="2" />
    </>
  );
}

const DRAWINGS: Partial<Record<FeaturedProjectKey, { color: string; draw: () => ReactNode }>> = {
  defter: { color: 'text-teal-600 dark:text-teal-400', draw: Ledger },
  alpine: { color: 'text-indigo-500 dark:text-indigo-400', draw: Peaks },
  verim: { color: 'text-emerald-600 dark:text-emerald-400', draw: Fields },
  zipure: { color: 'text-sky-600 dark:text-sky-400', draw: Archive },
  aven: { color: 'text-[#057869] dark:text-[#51cab5]', draw: Terminal },
};

/** The product's drawing, or nothing for one that has none. */
export function ProductDrawing({ product }: { product: FeaturedProjectKey }) {
  const drawing = DRAWINGS[product];
  if (!drawing) return null;
  const Draw = drawing.draw;

  return (
    <div aria-hidden="true" className={cn('h-44 sm:h-52', drawing.color)}>
      {/* A wash of its color from the corner, as on the cards of the home page. */}
      <span className="absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_100%_0%,currentColor,transparent)] opacity-10" />
      <svg
        viewBox="0 0 600 200"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-full"
      >
        <Draw />
      </svg>
    </div>
  );
}
