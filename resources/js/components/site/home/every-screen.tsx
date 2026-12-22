import { useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import type { CSSProperties, ReactNode } from 'react';

/*
 * "On every screen", under the heading: five cards, each with the proportions of the screen it
 * stands for, so that the card's own edge is the device. The label stands where that screen
 * keeps its title. The browser shows this very page, down to these five cards.
 *
 * One dot goes through all of them, first as the full stop of the heading: the headline's end,
 * the place on the map, the ball, the caret, the axis of a part. The lines draw themselves once as the page opens,
 * then the dot makes one round and everything rests; under the pointer a card has its turn again
 * (`screens` in app.css). Those who prefer less motion see it finished.
 *
 * The drawings are decorative, in the manner of the products' (components/site/projects/
 * drawings.tsx); their units are the pixels of the widest layout.
 */

const hair = 'color-mix(in oklab, var(--foreground) 16%, transparent)';

/** A line that draws itself, `at` ms after the first of its card. */
const line = (at = 0) => ({ 'data-line': '', pathLength: 1, style: { '--at': `${at}ms` } as CSSProperties });

/** What fades in instead: fills, dots and dashed lines. */
const fade = (at = 0) => ({ 'data-fade': '', style: { '--at': `${at}ms` } as CSSProperties });

const solid = { fill: 'currentColor', stroke: 'none' };
const soft = { fill: 'currentColor', fillOpacity: 0.18, stroke: 'none' };

/** The dot, with the ring that goes out from it on its turn. */
function Dot({ x, y, r = 5 }: { x: number; y: number; r?: number }) {
  return (
    <g {...fade(800)}>
      <circle data-ring cx={x} cy={y} r={r} {...solid} opacity="0" />
      <circle cx={x} cy={y} r={r} {...solid} />
    </g>
  );
}

/** This page in a browser: the heading, the words under it and the cards, on the same columns. */
function Browser() {
  return (
    <>
      <g stroke={hair} {...fade()}>
        <path d="M0 60H394" />
        <rect x="127" y="21" width="140" height="22" rx="11" />
        <path d="M344 32h14m-7-7v14" />
      </g>
      <path d="M38 74H104" strokeWidth="5" {...line(100)} />
      <path d="M38 86H112" strokeWidth="5" opacity="0.4" {...line(200)} />
      <path d="M121 86H164" strokeWidth="5" {...line(300)} />
      <Dot x={174} y={86} r={4} />
      <rect x="36" y="99" width="42" height="7" rx="3.5" {...soft} {...fade(350)} />
      <path d="M131.2 101H262" strokeWidth="4" opacity="0.4" {...line(350)} />
      <rect x="129.2" y="109" width="42" height="11" rx="5.5" {...solid} {...fade(400)} />
      <rect x="175.2" y="109" width="40" height="11" rx="5.5" opacity="0.6" {...line(400)} />
      <rect x="36" y="130" width="89" height="44.2" rx="7.5" {...soft} {...fade(700)} />
      <g strokeOpacity="0.65">
        <rect x="36" y="130" width="89" height="44.2" rx="7.5" {...line(400)} />
        <rect x="36" y="178.5" width="89" height="44.2" rx="7.5" {...line(500)} />
        <rect x="129.2" y="130" width="135.6" height="92.7" rx="7.5" {...line(600)} />
        <rect x="269" y="130" width="42.4" height="92.7" rx="7.5" {...line(700)} />
        <rect x="315.6" y="130" width="42.4" height="92.7" rx="7.5" {...line(800)} />
      </g>
    </>
  );
}

/** A map on a phone, with the way to a place. */
function Phone() {
  return (
    <>
      <defs>
        <linearGradient id="screens-map" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.14" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.26" stopColor="#fff" />
        </linearGradient>
        <mask id="screens-map-top" maskUnits="userSpaceOnUse" x="-10" y="0" width="210" height="410">
          <rect x="-10" width="210" height="410" fill="url(#screens-map)" stroke="none" />
        </mask>
      </defs>
      <rect data-island x="112" y="23" width="53" height="18" rx="9" fill={hair} stroke="none" />
      <g stroke={hair} mask="url(#screens-map-top)" {...fade()}>
        <path d="M-10 120L199 84M-10 190L199 158M-10 262L199 236M48 50L72 330M128 50L150 330M-10 226L62 214M137 167L199 292M20 40L-4 330M59 179L128 50" />
      </g>
      <path d="M59.1 179.4L137.2 167.4 143.2 242.9 65.4 252.7Z" {...soft} {...fade(200)} />
      <path
        d="M65.4 252.7L60 189.4Q59.1 179.4 69 177.9L127.3 168.9Q137.2 167.4 136.4 157.4L131.5 98"
        strokeWidth="2"
        {...line(200)}
      />
      <g {...fade(900)}>
        <path d="M131.5 98c-8-11-13-17-13-24a13 13 0 0 1 26 0c0 7-5 13-13 24Z" fill="var(--surface)" strokeWidth="2" />
        <circle cx="131.5" cy="74" r="4" {...solid} />
      </g>
      <Dot x={65.4} y={252.7} r={6} />
      <g {...fade(300)}>
        <rect x="12" y="292" width="165" height="92" rx="18" fill="var(--surface)" stroke={hair} />
        <path d="M30 314H98" strokeWidth="4" />
        <path d="M30 328H74" stroke={hair} strokeWidth="4" />
        <rect x="28" y="346" width="133" height="24" rx="12" {...soft} />
        <path d="M84 358h20m-6-5 6 5-6 5" />
        <path d="M66 397H123" stroke={hair} strokeWidth="3" />
      </g>
    </>
  );
}

function Platform({ x, y, width, at }: { x: number; y: number; width: number; at: number }) {
  const d = `M${x} 210V${y + 10}a10 10 0 0 1 10-10h${width - 20}a10 10 0 0 1 10 10V210`;

  return (
    <>
      <path d={d} fill="url(#screens-ground)" stroke="none" {...fade(at)} />
      <path d={d} stroke="url(#screens-edge)" {...line(at)} />
    </>
  );
}

/** A game: the ball jumps along the dotted arcs, over to the flag. */
function Game() {
  return (
    <>
      <defs>
        <linearGradient id="screens-ground" gradientUnits="userSpaceOnUse" x1="0" y1="110" x2="0" y2="197">
          <stop stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="screens-edge" gradientUnits="userSpaceOnUse" x1="0" y1="112" x2="0" y2="197">
          <stop offset="0.3" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0 140C40 106 84 104 122 130S214 80 262 92 340 128 394 96" stroke={hair} {...fade()} />
      <g {...fade()}>
        <circle cx="353" cy="32" r="4.5" {...solid} />
        <circle cx="338" cy="32" r="4.5" {...solid} />
        <circle cx="323" cy="32" r="4.5" opacity="0.5" />
      </g>
      <Platform x={36} y={138} width={76} at={100} />
      <Platform x={158} y={112} width={64} at={250} />
      <Platform x={278} y={138} width={80} at={400} />
      <g opacity="0.55">
        <path
          d="M70 131Q130 15.7 190 105M190 105Q248 15.7 306 131"
          strokeDasharray="1 7"
          strokeWidth="2"
          {...fade(600)}
        />
      </g>
      <g {...fade(800)}>
        <path d="M338 138V98" />
        <path d="M338 98l18 7-18 7Z" fill="currentColor" />
      </g>
      <g {...fade(600)}>
        <g data-ball-x>
          <g data-ball-y>
            <circle cx="70" cy="130" r="7" {...solid} />
          </g>
        </g>
      </g>
    </>
  );
}

/** Lines of code: where each starts, how long it is, and whether it is lit. */
const CODE = [
  [100, 62, true],
  [116, 96, false],
  [116, 128, false],
  [132, 84, true],
  [132, 112, false],
  [116, 48, false],
] as const;

/** An editor on the desktop, and what is written there beside it; the dot is the caret. */
function Desktop() {
  return (
    <>
      <g stroke={hair} {...fade()}>
        <path d="M0 60H599" />
        <path data-menu d="M124 32h26M166 32h34M216 32h22" strokeWidth="4" />
        <path d="M530 32h33" strokeWidth="4" />
        <rect x="492" y="27" width="22" height="10" rx="3.5" />
      </g>
      <rect
        x="60"
        y="96"
        width="479"
        height="360"
        rx="18"
        fill="color-mix(in oklab, var(--foreground) 3%, var(--surface))"
        stroke="none"
        {...fade()}
      />
      <g stroke={hair} {...fade(200)}>
        <path d="M60 136H539M316 136V410" />
        <path d="M140 116h52" strokeWidth="4" />
      </g>
      <rect x="60" y="96" width="479" height="360" rx="18" strokeOpacity="0.6" {...line()} />
      <g {...fade(300)}>
        <circle cx="82" cy="116" r="4" {...solid} />
        <circle cx="97" cy="116" r="4" />
        <circle cx="112" cy="116" r="4" />
      </g>
      {CODE.map(([x, width, lit], index) => {
        const y = 168 + index * 26;

        return (
          <path
            key={y}
            d={`M${x} ${y}h${width}`}
            stroke={lit ? undefined : hair}
            strokeWidth="5"
            {...line(300 + index * 90)}
          />
        );
      })}
      <path d="M116 324h72" strokeWidth="5" {...line(840)} />
      <Dot x={202} y={324} />
      <path d="M100 350h38" stroke={hair} strokeWidth="5" {...fade(840)} />

      {/* What the code makes. */}
      <rect x="344" y="164" width="167" height="92" rx="14" {...soft} {...fade(600)} />
      <rect x="344" y="164" width="167" height="92" rx="14" strokeOpacity="0.65" {...line(500)} />
      <path d="M364 232h54" strokeWidth="5" {...line(800)} />
      <circle cx="484" cy="191" r="9" {...fade(800)} />
      <g strokeOpacity="0.65">
        <rect x="344" y="270" width="77.5" height="62" rx="12" {...line(650)} />
        <rect x="433.5" y="270" width="77.5" height="62" rx="12" {...line(750)} />
      </g>
      <g stroke={hair} strokeWidth="4" {...fade(900)}>
        <path d="M360 314h34M449.5 314h26M346 354h118M346 374h84" />
      </g>
    </>
  );
}

/**
 * A part in CAD: its drawing with the measures, seen from above, and right below it the model, in
 * true isometric projection and on the same axis. On a phone only the model has room.
 */
function Part() {
  const plate =
    'M104.9 289.0L156.9 319.0A14.7 8.5 0 0 1 156.9 331.0L104.9 361.0A14.7 8.5 0 0 1 84.1 361.0L32.1 331.0A14.7 8.5 0 0 1 32.1 319.0L84.1 289.0A14.7 8.5 0 0 1 104.9 289.0Z';
  const side =
    'M27.8 325V337A14.7 8.5 0 0 0 32.1 343.0L84.1 373.0A14.7 8.5 0 0 0 104.9 373.0L156.9 343.0A14.7 8.5 0 0 0 161.2 337V325';

  return (
    <>
      <g className="max-md:hidden">
        <g stroke={hair} {...fade()}>
          <path d="M94.5 82V264" strokeDasharray="10 4 2 4" />
          <path d="M42 135H147" strokeDasharray="10 4 2 4" />
          <path d="M52.5 184V207M136.5 184V207M52.5 201H136.5" />
          <path d="M57.5 198l-5 3 5 3M131.5 198l5 3-5 3" />
        </g>
        <rect x="52.5" y="93" width="84" height="84" rx="12" {...line(100)} />
        <circle cx="94.5" cy="135" r="24" {...line(250)} />
        <circle cx="94.5" cy="135" r="13" {...line(350)} />
        {[66.5, 122.5].flatMap((x) =>
          [107, 163].map((y) => <circle key={`${x} ${y}`} cx={x} cy={y} r="5" {...line(450)} />),
        )}
      </g>

      <path d={side} fill="currentColor" fillOpacity="0.1" stroke="none" {...fade(600)} />
      <path d={plate} {...soft} {...fade(600)} />
      <path d={side} {...line(500)} />
      <path d={plate} {...line(400)} />
      {[
        [46, 325],
        [143, 325],
        [94.5, 353],
      ].map(([x, y]) => (
        <ellipse key={`${x} ${y}`} cx={x} cy={y} rx="6.1" ry="3.5" {...line(700)} />
      ))}
      <path
        d="M65.1 285V325A29.4 17 0 0 0 123.9 325V285A29.4 17 0 0 0 65.1 285Z"
        fill="var(--surface)"
        stroke="none"
        {...fade(600)}
      />
      <path d="M65.1 285V325A29.4 17 0 0 0 123.9 325V285A29.4 17 0 0 1 65.1 285Z" {...soft} {...fade(650)} />
      <path d="M65.1 285V325A29.4 17 0 0 0 123.9 325V285" {...line(600)} />
      <ellipse cx="94.5" cy="285" rx="29.4" ry="17" strokeWidth="2" {...line(700)} />
      <ellipse cx="94.5" cy="285" rx="15.9" ry="9.2" {...line(800)} />
      <Dot x={94.5} y={285} />
    </>
  );
}

type Screen = 'web' | 'mobile' | 'game' | 'desktop' | 'cad';

/**
 * In the order of the sentence next to them. The colors are those of the platforms further down
 * (home/about.tsx), but for the desktop: its violet is the light of the quotes right below.
 */
const SCREENS: readonly { key: Screen; box: string; place: string; label: string; draw: () => ReactNode }[] = [
  {
    key: 'web',
    box: '0 0 394 197',
    place:
      'max-md:aspect-[216/114] max-md:[grid-area:1/2] md:[grid-area:1/1/2/3] text-sky-600 dark:text-sky-300 [--glow:var(--color-sky-500)]',
    label: 'left-[9.13cqw] top-[8.1cqw]',
    draw: Browser,
  },
  {
    key: 'mobile',
    box: '0 0 189 410',
    place:
      'max-md:[grid-area:1/1/3/2] md:[grid-area:1/6/3/7] text-emerald-600 dark:text-emerald-300 [--glow:var(--color-emerald-500)] [--reach:130%_55%]',
    label: 'left-[12.7cqw] top-[15.35cqw] md:top-[17cqw]',
    draw: Phone,
  },
  {
    key: 'game',
    box: '0 0 394 197',
    place:
      'max-md:aspect-[216/114] max-md:[grid-area:2/2] md:[grid-area:2/1/3/3] text-orange-600 dark:text-orange-300 [--glow:var(--color-orange-500)]',
    label: 'left-[9.13cqw] top-[8.1cqw]',
    draw: Game,
  },
  {
    key: 'desktop',
    box: '0 0 599 410',
    place:
      'max-md:aspect-[599/410] max-md:[grid-area:3/2] md:[grid-area:1/3/3/6] text-indigo-600 dark:text-indigo-300 [--glow:var(--color-indigo-500)] [--reach:75%_90%]',
    label: 'left-[6cqw] top-[5.32cqw]',
    draw: Desktop,
  },
  {
    key: 'cad',
    box: '0 0 189 410',
    place:
      'max-md:[grid-area:3/1] md:[grid-area:1/7/3/8] text-pink-600 dark:text-pink-300 [--glow:var(--color-pink-500)] [--reach:130%_55%]',
    label: 'left-[12.7cqw] top-[10.08cqw] md:top-[17cqw]',
    draw: Part,
  },
];

export function EveryScreen() {
  const t = useMessages().hero.screens;

  return (
    <ul
      role="list"
      aria-label={t.label}
      className="screens grid grid-cols-[114fr_216fr] gap-3 md:aspect-[1216/350] md:grid-cols-7 md:grid-rows-2 md:gap-4"
    >
      {SCREENS.map(({ key, box, place, label, draw: Draw }, index) => (
        <li
          key={key}
          data-screen={key}
          style={{ '--turn': index } as CSSProperties}
          className={cn('screen card @container relative isolate min-w-0 overflow-hidden', place)}
        >
          <svg
            viewBox={box}
            preserveAspectRatio="xMidYMax slice"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="absolute inset-0 size-full"
          >
            <Draw />
          </svg>
          <span className={cn('text-muted-foreground absolute -translate-y-1/2 text-xs/none font-medium', label)}>
            {t[key]}
          </span>
        </li>
      ))}
    </ul>
  );
}
