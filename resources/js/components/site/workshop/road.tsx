import { useMessages, useRoutes } from '@/i18n';
import { FEATURED_PROJECTS, type FeaturedProject, type FeaturedProjectKey } from '@/content/projects';
import { cn } from '@/lib/utils';
import type { Stage } from '@/types';
import { Link } from '@inertiajs/react';
import { Bell, Check } from 'lucide-react';
import type { CSSProperties } from 'react';

/*
 * The road on /workshop: five stops from an idea to a product that is out, and each project at
 * the one it has reached. From lg it winds across the card; below that it runs down the side,
 * with the stops beside it. The stops are a list either way, and the line behind them is only
 * drawn. On arrival the line draws itself and the projects come up at their stops (`road-*` in
 * app.css), unless less motion is wanted.
 */

/** Each stop: its color, and from lg how far down the card (px) the line passes through it. */
const STOPS: Record<Stage, { color: string; y: number }> = {
  idea: { color: '#f59e0b', y: 280 },
  design: { color: '#ec4899', y: 180 },
  build: { color: '#8b5cf6', y: 280 },
  polish: { color: '#0ea5e9', y: 180 },
  // Higher than the others: Nothing travels above it, and what is out needs up to three rows below.
  live: { color: '#10b981', y: 120 },
};

export const STAGES = Object.keys(STOPS) as Stage[];

/** The card's height from lg, which the line is drawn to (`lg:h-108`). */
const HEIGHT = 432;

/** Through the middle of five equal columns, 200 units each; flat at every stop. */
const LINE = STAGES.map((stage, index) => {
  const { y } = STOPS[stage];
  const x = 100 + index * 200;
  if (index === 0) return `M40 ${y}H${x + 40}`;
  const before = STOPS[STAGES[index - 1]].y;

  return `C${x - 100} ${before} ${x - 100} ${y} ${x - 40} ${y}H${x + (index === STAGES.length - 1 ? 80 : 40)}`;
}).join('');

export type Stages = Record<FeaturedProjectKey, Stage>;

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

function Winding() {
  return (
    <svg
      viewBox={`0 0 1000 ${HEIGHT}`}
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      className="absolute inset-0 -z-10 size-full motion-safe:animate-[road-draw_1.6s_ease-in-out_both] max-lg:hidden"
    >
      <defs>
        <linearGradient id="road" gradientUnits="userSpaceOnUse" x1="100" x2="900" y1="0" y2="0">
          {STAGES.map((stage, index) => (
            <stop key={stage} offset={index / (STAGES.length - 1)} stopColor={STOPS[stage].color} />
          ))}
        </linearGradient>
      </defs>
      {/* Its width stays the same however wide the card is. */}
      <path
        d={LINE}
        stroke="url(#road)"
        strokeWidth="36"
        strokeOpacity="0.14"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path d={LINE} stroke="url(#road)" strokeWidth="12" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** A project on its way: pressed, it's picked in the form that promises an email when it's out. */
function Traveler({ project, small, onPick }: { project: FeaturedProject; small: boolean; onPick: () => void }) {
  const copy = useMessages().workshop.road;

  return (
    <button
      type="button"
      onClick={onPick}
      title={small ? project.name : undefined}
      className={cn(
        'group/traveler bg-surface dark:bg-muted flex h-16 cursor-pointer items-center gap-3 rounded-full text-left whitespace-nowrap shadow-lg ring-1 shadow-black/10 ring-black/5 transition-[translate] duration-300 motion-safe:hover:-translate-y-1 dark:ring-white/10',
        small ? 'px-2' : 'pr-6 pl-3',
        focusRing,
      )}
    >
      {project.icon && <img src={project.icon} alt="" className="size-12" />}
      <span className={cn(small && 'sr-only')}>
        <span className="block text-base/5 font-medium tracking-[-0.02em]">{project.name}</span>
        <span className="text-muted-foreground group-hover/traveler:text-foreground mt-0.5 flex items-center gap-1.5 text-xs">
          <Bell className="size-3" aria-hidden="true" />
          {copy.tellMe}
        </span>
      </span>
    </button>
  );
}

export function Road({ stages, onPick }: { stages: Stages; onPick: (project: FeaturedProjectKey) => void }) {
  const t = useMessages();
  const copy = t.workshop.road;
  const routes = useRoutes();

  return (
    <section aria-label={copy.label} className="card p-gutter relative isolate overflow-hidden lg:p-0">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 -z-10 size-96 rounded-full bg-amber-500 opacity-[0.12] blur-3xl"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 -z-10 size-96 rounded-full bg-emerald-500 opacity-[0.12] blur-3xl"
      />
      <Winding />

      <ol role="list" className="flex flex-col lg:grid lg:h-108 lg:grid-cols-5">
        {STAGES.map((stage, index) => {
          const { color, y } = STOPS[stage];
          const here = FEATURED_PROJECTS.filter(({ key }) => stages[key] === stage);
          const last = stage === 'live';
          const busy = !last && here.length > 0;
          // More than two don't fit over a stop with their names.
          const crowded = here.length > 2;

          return (
            <li
              key={stage}
              style={
                {
                  '--y': `${y}px`,
                  '--stop': color,
                  '--next': STOPS[STAGES[Math.min(index + 1, STAGES.length - 1)]].color,
                  '--wait': `${200 + index * 280}ms`,
                } as CSSProperties
              }
              className="relative flex flex-col gap-4 pb-10 pl-16 last:pb-0 lg:block lg:p-0"
            >
              {/* The road down the side, stop to stop. */}
              {!last && (
                <span
                  aria-hidden="true"
                  className="absolute top-4 -bottom-4 left-3 w-2 bg-linear-to-b from-(--stop) to-(--next) lg:hidden"
                />
              )}

              {/* The stop itself: large where a project stands, checked where they are out, and a mere
                  milestone that the road runs through where none is now. */}
              <span
                aria-hidden="true"
                className="absolute top-0 left-0 flex size-8 items-center justify-center lg:top-(--y) lg:left-1/2 lg:-translate-1/2"
              >
                {busy && (
                  <span className="absolute inset-0 rounded-full bg-(--stop) opacity-40 motion-safe:animate-[road-pulse_2.4s_ease-out_infinite]" />
                )}
                <span
                  className={cn(
                    'relative flex items-center justify-center rounded-full bg-(--stop)',
                    last || busy ? 'border-surface size-8 border-4' : 'size-5',
                    last && 'text-white',
                  )}
                >
                  {last && <Check className="size-4" strokeWidth={3} />}
                </span>
              </span>

              <div className="lg:absolute lg:inset-x-2 lg:top-[calc(var(--y)+2rem)] lg:text-center">
                <h2 className="text-lg font-medium tracking-[-0.02em]">{copy.stops[stage].name}</h2>
                <p className="text-muted-foreground mt-0.5 text-sm">{copy.stops[stage].text}</p>

                {last && here.length > 0 && (
                  <ul role="list" className="mt-4 flex flex-wrap gap-2 lg:mx-auto lg:w-40 lg:justify-center">
                    {here.map(({ key, name, icon, beta }) => (
                      <li key={key}>
                        <Link
                          href={`${routes.projects().url}#${key}`}
                          title={name}
                          className={cn(
                            'relative block size-12 rounded-md transition-[scale] duration-300 motion-safe:hover:scale-110',
                            focusRing,
                          )}
                        >
                          {icon ? <img src={icon} alt={name} className="size-12" /> : name}
                          {/* Out, but not finished: a tag over the foot of its icon. */}
                          {beta && (
                            <span className="bg-surface dark:bg-muted absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full px-1.5 text-xs font-medium shadow-sm ring-1 ring-black/5 dark:ring-white/10">
                              {t.projects.beta}
                            </span>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {!last && (busy || stage === 'idea') && (
                <ul
                  role="list"
                  className={cn(
                    'flex gap-3 motion-safe:animate-[road-arrive_700ms_cubic-bezier(0.2,0.8,0.2,1)_var(--wait)_both] lg:absolute lg:inset-x-0 lg:bottom-[calc(100%-var(--y)+2rem)]',
                    crowded ? 'flex-wrap lg:justify-center' : 'flex-col items-start lg:items-center',
                  )}
                >
                  {here.map((project) => (
                    <li key={project.key}>
                      <Traveler project={project} small={crowded} onPick={() => onPick(project.key)} />
                    </li>
                  ))}
                  {!busy && (
                    <li className="border-muted-foreground/40 text-muted-foreground flex h-16 items-center rounded-full border-2 border-dashed px-6 text-sm font-medium">
                      {copy.next}
                    </li>
                  )}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
