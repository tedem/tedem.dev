import defterIcon from '@/../images/projects/defter.svg';
import netwendIcon from '@/../images/projects/netwend.png';
import verimIcon from '@/../images/projects/verim.svg';
import { useMessages } from '@/i18n';
import { playSound } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import { AppWindow, Gamepad2, Globe, type LucideIcon, Smartphone } from 'lucide-react';
import { type CSSProperties, type ReactNode, useRef, useState } from 'react';

/*
 * The home page heading, "From idea to product, on every screen", as a picture beside it: a
 * site, a phone app, a game and a desktop app. As the page opens they are pencil drawings
 * that fill in from one side to the other. Then the screen the heading names comes to the
 * front, and the others step back. The buttons under them pick one by hand.
 *
 * The drawings are SVG, so they stay sharp at any size, and decorative: the heading says it
 * in words. Motion is in app.css under "The screens beside the heading"; those who prefer
 * less see the four finished, and the buttons still work.
 */

/* -------------------------------------------------------------------------- */
/* Drawings                                                                   */
/* -------------------------------------------------------------------------- */

const line = 'var(--border)';
const ink = (strength: number) => `color-mix(in oklab, var(--foreground) ${strength}%, transparent)`;

/** Grows from its foot, one after another. */
const grow = (index: number) => ({
  className:
    'origin-bottom [transform-box:fill-box] motion-safe:animate-[bar-grow_800ms_cubic-bezier(0.2,0.8,0.2,1)_both]',
  style: { animationDelay: `${index * 60}ms` },
});

/** The site: Defter's dashboard in a browser. */
function Web() {
  const bars = [46, 70, 58, 92, 76, 108, 96, 128];

  return (
    <>
      <rect width="620" height="400" rx="22" fill="var(--card)" stroke={line} />
      <path d="M0 48H620M150 48V400" stroke={line} />
      {['#ff5f57', '#febc2e', '#28c840'].map((color, index) => (
        <circle key={color} cx={26 + index * 18} cy="24" r="5.5" fill={color} />
      ))}
      <rect x="190" y="12" width="270" height="24" rx="12" fill={ink(6)} />
      <text x="325" y="28.5" textAnchor="middle" fontSize="12" fontWeight="500" fill={ink(65)}>
        usedefter.com
      </text>

      <image href={defterIcon} x="16" y="62" width="34" height="34" />
      <text x="56" y="84" fontSize="16" fontWeight="600" fill="var(--foreground)">
        Defter
      </text>
      <rect x="14" y="112" width="122" height="30" rx="10" fill="#0f766e" opacity="0.16" />
      {[0, 1, 2, 3, 4].map((row) => (
        <g key={row}>
          <rect x="26" y={121 + row * 38} width="12" height="12" rx="4" fill={row ? ink(18) : '#14b8a6'} />
          <rect
            x="48"
            y={123 + row * 38}
            width={[62, 48, 70, 54, 40][row]}
            height="8"
            rx="4"
            fill={ink(row ? 14 : 45)}
          />
        </g>
      ))}

      {[0, 1, 2].map((card) => (
        <g key={card} transform={`translate(${172 + card * 144} 70)`}>
          <rect width="130" height="78" rx="14" fill={card ? ink(4) : '#0f766e'} />
          <rect x="14" y="16" width="50" height="7" rx="3.5" fill={card ? ink(20) : '#ffffff80'} />
          <rect x="14" y="34" width={[84, 66, 74][card]} height="14" rx="7" fill={card ? ink(55) : '#fff'} />
          <path
            d="M14 64l16-5 14 3 18-8 16 4 22-9"
            fill="none"
            stroke={card ? '#14b8a6' : '#99f6e4'}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}

      <rect x="172" y="164" width="274" height="212" rx="14" fill={ink(4)} />
      <rect x="190" y="182" width="86" height="9" rx="4.5" fill={ink(40)} />
      {bars.map((height, index) => (
        <rect
          key={height}
          x={192 + index * 30}
          y={358 - height}
          width="18"
          height={height}
          rx="6"
          fill={index === 7 ? '#14b8a6' : '#14b8a670'}
          {...grow(index)}
        />
      ))}
      <rect x="460" y="164" width="130" height="212" rx="14" fill={ink(4)} />
      {['#14b8a6', '#f59e0b', '#8b5cf6', '#ec4899', '#38bdf8'].map((color, row) => (
        <g key={color} transform={`translate(474 ${182 + row * 38})`}>
          <circle cx="11" cy="11" r="11" fill={color} />
          <rect x="30" y="3" width={[60, 48, 66, 44, 56][row]} height="6" rx="3" fill={ink(40)} />
          <rect x="30" y="14" width={[36, 42, 30, 38, 26][row]} height="5" rx="2.5" fill={ink(16)} />
        </g>
      ))}
    </>
  );
}

/** The phone app: Verim's fields seen from above, one of them picked. */
function Phone() {
  return (
    <>
      <defs>
        <clipPath id="hero-phone">
          <rect x="6" y="6" width="158" height="338" rx="25" />
        </clipPath>
      </defs>
      <rect width="170" height="350" rx="31" fill="#0b0b0d" stroke="#5a5a60" strokeWidth="1.5" />
      <g clipPath="url(#hero-phone)">
        <rect width="170" height="350" fill="#3f8f4a" />
        <path d="M-5 40L60 18 88 92-5 122Z" fill="#86b94f" />
        <path d="M66 16L175-6V70L94 90Z" fill="#d9b44a" />
        <path d="M-5 128L90 98 112 170 18 212-5 200Z" fill="#2f7d43" />
        <path d="M96 96L175 76V160L118 172Z" fill="#a3c85a" />
        <path d="M22 216L114 176 128 250 40 268Z" fill="#c58f3d" />
        <path d="M120 178L175 166V250L134 250Z" fill="#4fa257" />
        <g stroke="#00000022" strokeWidth="2">
          <path d="M2 56L74 32M6 74L80 50M10 92L84 70M100 24L168 8M104 42L172 26M106 60L172 44M4 146L96 116M10 164L102 134M16 182L108 152" />
        </g>
        <path d="M-5 206L175 158" stroke="#e8dfc8" strokeWidth="5" opacity="0.7" />
        <path
          d="M96 96L175 76V160L118 172Z"
          fill="#ffffff2e"
          stroke="#fff"
          strokeWidth="2.5"
          strokeDasharray="6 5"
          className="motion-safe:animate-[screen-dash_1.6s_linear_infinite]"
        />
        <g className="origin-bottom [transform-box:fill-box] motion-safe:animate-[screen-bob_2.4s_ease-in-out_infinite]">
          <path d="M136 130c-10-13-15-19-15-27a15 15 0 0 1 30 0c0 8-5 14-15 27Z" fill="#fff" />
          <circle cx="136" cy="103" r="6" fill="#15803d" />
        </g>
        <rect x="6" y="232" width="158" height="112" rx="22" fill="var(--card)" />
        <rect x="72" y="240" width="26" height="3.5" rx="1.75" fill={ink(20)} />
        <image href={verimIcon} x="16" y="250" width="30" height="30" />
        <text x="52" y="263" fontSize="12.5" fontWeight="600" fill="var(--foreground)">
          Verim
        </text>
        <rect x="52" y="269" width="58" height="5" rx="2.5" fill={ink(20)} />
        {[16, 24, 20, 32, 27, 38, 34].map((height, index) => (
          <rect
            key={height}
            x={20 + index * 19}
            y={330 - height}
            width="12"
            height={height}
            rx="4"
            fill={index === 5 ? '#16a34a' : '#16a34a66'}
            {...grow(index)}
          />
        ))}
      </g>
      <rect x="60" y="14" width="50" height="14" rx="7" fill="#0b0b0d" />
    </>
  );
}

/** One stretch of the game's ground, drawn twice so that it can run on without an end. */
function Track() {
  return (
    <>
      <rect y="176" width="440" height="50" fill="#4c1d5f" />
      <rect y="176" width="440" height="7" fill="#f472b6" />
      <path d="M126 176l11-22 11 22ZM346 176l11-22 11 22Z" fill="#fde68a" />
      {[40, 66, 92, 206, 232, 258].map((x) => (
        <circle key={x} cx={x} cy="140" r="6.5" fill="#fbbf24" stroke="#fef3c7" strokeWidth="1.5" />
      ))}
      <rect x="196" y="156" width="74" height="7" rx="3.5" fill="#a855f7" opacity="0.7" />
    </>
  );
}

/** The game: a small runner on a handheld, at dusk. */
function Game() {
  return (
    <>
      <defs>
        <linearGradient id="hero-dusk" x2="0" y2="1">
          <stop stopColor="#3b1470" />
          <stop offset="0.6" stopColor="#c0397f" />
          <stop offset="1" stopColor="#fb923c" />
        </linearGradient>
        <clipPath id="hero-game">
          <rect x="62" y="16" width="316" height="198" rx="12" />
        </clipPath>
      </defs>
      <rect width="440" height="230" rx="44" fill="#17171b" stroke="#5a5a60" strokeWidth="1.5" />
      <g clipPath="url(#hero-game)">
        <rect x="62" y="16" width="316" height="198" fill="url(#hero-dusk)" />
        <circle cx="286" cy="112" r="34" fill="#fde68a" />
        <circle cx="286" cy="112" r="48" fill="#fde68a" opacity="0.2" />
        <g className="motion-safe:animate-[screen-run_22s_linear_infinite]">
          {[0, 440].map((x) => (
            <path
              key={x}
              transform={`translate(${x})`}
              d="M0 150L50 96 92 138 146 82 204 146 262 104 312 142 366 90 440 150V226H0Z"
              fill="#6d2275"
              opacity="0.8"
            />
          ))}
        </g>
        <g className="motion-safe:animate-[screen-run_4.4s_linear_infinite]">
          {[0, 440].map((x) => (
            <g key={x} transform={`translate(${x})`}>
              <Track />
            </g>
          ))}
        </g>
        {/* Jumps twice while the ground runs by once: over both pairs of spikes. */}
        <g className="motion-safe:animate-[screen-jump_2.2s_linear_infinite]">
          <rect x="112" y="150" width="26" height="26" rx="7" fill="#fff" />
          <circle cx="123" cy="161" r="2.4" fill="#17171b" />
          <circle cx="132" cy="161" r="2.4" fill="#17171b" />
        </g>
        {[0, 1, 2].map((heart) => (
          <path
            key={heart}
            transform={`translate(${76 + heart * 17} 28)`}
            d="M6 11C1 7 0 5 0 3.200A3.200 3.200 0 0 1 6 2 3.200 3.200 0 0 1 12 3.200C12 5 11 7 6 11Z"
            fill={heart < 2 ? '#fb7185' : '#ffffff40'}
          />
        ))}
        <rect x="318" y="27" width="46" height="13" rx="6.5" fill="#00000050" />
        <circle cx="326" cy="33.5" r="3.500" fill="#fbbf24" />
        <rect x="334" y="31" width="24" height="5" rx="2.500" fill="#fff" />
      </g>
      <circle cx="32" cy="72" r="16" fill="#2b2b31" />
      <circle cx="32" cy="70" r="10" fill="#4a4a52" />
      <path d="M27 128h10v9h9v10h-9v9H27v-9h-9v-10h9Z" fill="#4a4a52" />
      {[
        ['408', '58', '#f472b6'],
        ['422', '72', '#60a5fa'],
        ['394', '72', '#34d399'],
        ['408', '86', '#fbbf24'],
      ].map(([x, y, color]) => (
        <circle key={color} cx={x} cy={y} r="6.500" fill={color} />
      ))}
      <circle cx="408" cy="146" r="16" fill="#2b2b31" />
      <circle cx="408" cy="144" r="10" fill="#4a4a52" />
    </>
  );
}

/** The desktop app: Netwend watching a connection. */
function Desktop() {
  return (
    <>
      <defs>
        <linearGradient id="hero-wave" x2="1">
          <stop stopColor="#38bdf8" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="hero-wave-fill" x2="0" y2="1">
          <stop stopColor="#6366f1" stopOpacity="0.45" />
          <stop offset="1" stopColor="#6366f1" stopOpacity="0" />
        </linearGradient>
        <clipPath id="hero-chart">
          <rect x="28" y="150" width="504" height="140" rx="14" />
        </clipPath>
      </defs>
      <rect width="560" height="380" rx="22" fill="#0e121b" stroke="#ffffff26" />
      {['#ff5f57', '#febc2e', '#28c840'].map((color, index) => (
        <circle key={color} cx={26 + index * 18} cy="25" r="5.500" fill={color} />
      ))}
      <image href={netwendIcon} x="26" y="58" width="60" height="60" />
      <text x="100" y="86" fontSize="22" fontWeight="600" fill="#fff">
        Netwend
      </text>
      <rect x="100" y="98" width="104" height="8" rx="4" fill="#ffffff30" />
      <rect x="430" y="70" width="102" height="34" rx="17" fill="#10b98126" />
      <circle cx="450" cy="87" r="5" fill="#34d399" />
      <rect x="464" y="83" width="50" height="8" rx="4" fill="#6ee7b7" />

      <rect x="28" y="150" width="504" height="140" rx="14" fill="#ffffff0a" />
      <path d="M28 185H532M28 220H532M28 255H532" stroke="#ffffff10" />
      <g clipPath="url(#hero-chart)">
        <g className="motion-safe:animate-[screen-wave_9s_linear_infinite]">
          {[0, 504].map((x) => (
            <g key={x} transform={`translate(${28 + x})`}>
              <path
                d="M0 230C42 230 42 184 84 184S126 246 168 246 210 200 252 200 294 236 336 236 378 176 420 176 462 230 504 230V290H0Z"
                fill="url(#hero-wave-fill)"
              />
              <path
                d="M0 230C42 230 42 184 84 184S126 246 168 246 210 200 252 200 294 236 336 236 378 176 420 176 462 230 504 230"
                fill="none"
                stroke="url(#hero-wave)"
                strokeWidth="3.500"
              />
            </g>
          ))}
        </g>
      </g>
      {['#38bdf8', '#818cf8', '#a78bfa', '#34d399'].map((color, index) => (
        <g key={color} transform={`translate(${28 + index * 129} 306)`}>
          <rect width="117" height="50" rx="13" fill="#ffffff0d" />
          <circle cx="20" cy="25" r="7" fill={color} />
          <rect x="36" y="15" width={[56, 44, 62, 50][index]} height="8" rx="4" fill="#ffffffb0" />
          <rect x="36" y="29" width={[36, 50, 30, 42][index]} height="6" rx="3" fill="#ffffff30" />
        </g>
      ))}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* The four on the stage                                                      */
/* -------------------------------------------------------------------------- */

type Place = { x: number; y: number; scale: number; turn: number };

type Screen = {
  key: 'web' | 'mobile' | 'game' | 'desktop';
  icon: LucideIcon;
  tint: string;
  /** The drawing's own size, and its width on the stage in hundredths of the stage's. */
  size: readonly [number, number];
  width: number;
  /** Among the others, and at the front; `x` and `y` from the middle in hundredths. */
  /** Whose screen it is, named over the stage; a game of its own is not out yet. */
  product?: string;
  among: Place;
  front: number;
  depth: number;
  drawing: () => ReactNode;
  /** The pencil drawing: the outline is added to it. */
  sketch: string;
  radius: number;
};

/** In the order of the heading's words (`hero.places`), whose first is all of them. */
const SCREENS: readonly Screen[] = [
  {
    key: 'web',
    product: 'Defter',
    icon: Globe,
    tint: '#14b8a6',
    size: [620, 400],
    width: 62,
    among: { x: 13, y: -13, scale: 0.94, turn: -13 },
    front: 1.36,
    depth: 1,
    drawing: Web,
    radius: 22,
    sketch:
      'M0 48H620M150 48V400M190 12h270v24H190ZM172 70h130v78H172ZM316 70h130v78H316ZM460 70h130v78H460ZM172 164h274v212H172ZM460 164h130v212H460ZM192 358v-60M232 358v-90M272 358v-70M312 358v-120M352 358v-100M392 358v-130M20 80h90M20 130h90M20 168h70M20 206h90',
  },
  {
    key: 'mobile',
    product: 'Verim',
    icon: Smartphone,
    tint: '#22c55e',
    size: [170, 350],
    width: 18,
    among: { x: 31, y: 12, scale: 1.12, turn: -16 },
    front: 1.7,
    depth: 4,
    drawing: Phone,
    radius: 31,
    sketch:
      'M60 14h50v14H60ZM-0 124L90 98 170 76M66 16L94 90 128 250M0 208L170 160M6 232h158M52 262h60M20 330v-24M50 330v-36M80 330v-20M110 330v-44M136 130c-10-13-15-19-15-27a15 15 0 0 1 30 0c0 8-5 14-15 27Z',
  },
  {
    key: 'game',
    icon: Gamepad2,
    tint: '#ec4899',
    size: [440, 230],
    width: 44,
    among: { x: -13, y: 20, scale: 1.1, turn: 11 },
    front: 1.85,
    depth: 3,
    drawing: Game,
    radius: 44,
    sketch:
      'M62 16h316v198H62ZM62 176h316M62 150L110 96 152 138 206 82 264 146 322 104 378 146M112 150h26v26h-26ZM200 176l11-22 11 22M252 112a34 34 0 1 0 68 0a34 34 0 1 0-68 0M16 72a16 16 0 1 0 32 0a16 16 0 1 0-32 0M392 146a16 16 0 1 0 32 0a16 16 0 1 0-32 0M32 128v28M18 142h28',
  },
  {
    key: 'desktop',
    product: 'Netwend',
    icon: AppWindow,
    tint: '#6366f1',
    size: [560, 380],
    width: 56,
    among: { x: -20, y: -12, scale: 0.9, turn: 15 },
    front: 1.46,
    depth: 2,
    drawing: Desktop,
    radius: 22,
    sketch:
      'M0 48H560M26 58h60v60H26ZM100 80h110M100 102h80M430 70h102v34H430ZM28 150h504v140H28ZM28 230C70 230 70 184 112 184S154 246 196 246 238 200 280 200 322 236 364 236 406 176 448 176 490 230 532 230M28 306h117v50H28ZM157 306h117v50H157ZM286 306h117v50H286ZM415 306h117v50H415Z',
  },
];

/** Where a screen stands: at the front, pushed aside by the one that is, or among the four. */
function placeOf(screen: Screen, index: number, shown: number): Place {
  if (shown === 0) return screen.among;
  if (shown === index + 1) return { x: 0, y: 0, scale: screen.front, turn: 0 };
  const { x, y, scale, turn } = screen.among;

  return { x: x * 1.45, y: y * 1.35, scale: scale * 0.72, turn: turn * 1.6 };
}

/** The stage: `shown` is the place the heading names, 0 for all of them. */
export function Screens({ shown, onPick }: { shown: number; onPick: (index: number) => void }) {
  const copy = useMessages().hero;
  const stage = useRef<HTMLDivElement>(null);
  // The drawings are made once; from the first screen that comes forward on, they are done.
  const [drawn, setDrawn] = useState(false);
  if (shown !== 0 && !drawn) setDrawn(true);

  // The screens lean a little towards the pointer, the near ones more.
  const lean = (event: React.PointerEvent) => {
    const box = stage.current?.getBoundingClientRect();
    if (!box || event.pointerType !== 'mouse') return;
    stage.current?.style.setProperty('--lean-x', String((event.clientX - box.left) / box.width - 0.5));
    stage.current?.style.setProperty('--lean-y', String((event.clientY - box.top) / box.height - 0.5));
  };
  const settle = () => {
    stage.current?.style.removeProperty('--lean-x');
    stage.current?.style.removeProperty('--lean-y');
  };

  return (
    <div
      className="screens flex min-w-0 flex-col gap-5"
      style={{ '--tint': shown ? SCREENS[shown - 1].tint : '#6d7cf5' } as CSSProperties}
    >
      {/* The light of the screen at the front, over the whole card (home/hero.tsx). */}
      <div aria-hidden="true" className="screens-glow pointer-events-none absolute inset-0 -z-10" />

      {/* What is at the front. The buttons below say it to screen readers. */}
      <p aria-hidden="true" className="text-muted-foreground grid text-xs font-medium max-lg:hidden lg:py-1.5">
        {[null, ...SCREENS].map((screen, index) => (
          <span
            key={screen?.key ?? 'all'}
            className={cn(
              'col-start-1 row-start-1 text-right transition-opacity duration-500',
              index !== shown && 'opacity-0',
            )}
          >
            {screen === null
              ? SCREENS.map(({ product }) => product)
                  .filter(Boolean)
                  .join(' · ')
              : [screen.product, copy.screens[screen.key]].filter(Boolean).join(' · ')}
          </span>
        ))}
      </p>

      <div
        ref={stage}
        aria-hidden="true"
        data-drawn={drawn || undefined}
        onPointerMove={lean}
        onPointerLeave={settle}
        className="@container relative my-auto aspect-[100/74] w-full"
      >
        {SCREENS.map((screen, index) => {
          const { x, y, scale, turn } = placeOf(screen, index, shown);
          const active = shown === index + 1;
          const aside = shown !== 0 && !active;
          const [width, height] = screen.size;
          const Drawing = screen.drawing;

          return (
            <div
              key={screen.key}
              data-screen={screen.key}
              onClick={() => onPick(active ? 0 : index + 1)}
              className={cn(
                'screen absolute top-1/2 left-1/2 cursor-pointer',
                aside && 'opacity-45 blur-[1.5px] hover:opacity-80 hover:blur-none',
              )}
              style={
                {
                  width: `${screen.width}cqw`,
                  zIndex: active ? 10 : screen.depth,
                  '--at-x': `${x}cqw`,
                  '--at-y': `${y}cqw`,
                  '--scale': scale,
                  '--turn': `${turn}deg`,
                  '--depth': screen.depth,
                  '--wait': `${index * 260}ms`,
                } as CSSProperties
              }
            >
              <div className={cn('screen-float', aside && '[&_*]:[animation-play-state:paused]')}>
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  className="screen-product block w-full overflow-visible"
                  // Its charts grow again as it comes to the front.
                  key={String(active)}
                >
                  <Drawing />
                </svg>
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  fill="none"
                  className="screen-sketch absolute inset-0 w-full overflow-visible"
                >
                  <rect width={width} height={height} rx={screen.radius} pathLength="1" />
                  <path d={screen.sketch} pathLength="1" />
                </svg>
              </div>
            </div>
          );
        })}
      </div>

      <div
        role="group"
        aria-label={copy.screensLabel}
        className="glass relative z-10 flex max-w-full flex-wrap justify-center self-center rounded-[1.5rem] p-1 lg:self-end"
      >
        {SCREENS.map(({ key, icon: Icon }, index) => {
          const active = shown === index + 1;

          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => {
                onPick(active ? 0 : index + 1);
                playSound('click');
              }}
              className={cn(
                'focus-visible:ring-ring flex h-9 cursor-pointer items-center gap-2 rounded-full px-3 text-xs font-medium transition-colors duration-300 outline-none focus-visible:ring-2 sm:px-3.5',
                active ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="size-4 max-sm:hidden lg:max-xl:hidden" aria-hidden="true" />
              {copy.screens[key]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
