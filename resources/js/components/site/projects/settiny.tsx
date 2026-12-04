import { cell, Cells } from '@/components/site/cells';
import { LiveBadge } from '@/components/site/project-cells';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FeaturedProject } from '@/content/projects';
import { LOCALES, useLocale, useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import { ArrowLeftRight, ArrowUpRight, Crosshair, Mouse, type LucideIcon, Users } from 'lucide-react';
import { useId, useState } from 'react';

/*
 * Settiny on /projects, dressed in its own indigo: what it is, a small working piece of it
 * (the eDPI the site compares players by), and what is on it. Nothing is loaded from
 * settiny.com; the page only links there.
 */

/** One icon per feature, in the order of projects.settiny.features. */
const FEATURE_ICONS: readonly LucideIcon[] = [Crosshair, Mouse, Users, ArrowLeftRight];

/** CS2's degrees per count at sensitivity 1 (its "m_yaw"), for cm/360. */
const CS2_YAW = 0.022;

/** "1,25" or "1.25" -> 1.25; anything that is not a positive number -> null. */
function parse(value: string) {
  const number = Number(value.trim().replace(',', '.'));
  return Number.isFinite(number) && number > 0 ? number : null;
}

/** DPI and sensitivity in, eDPI and the CS2 cm/360 out, as the visitor types. */
function Calculator() {
  const t = useMessages();
  const copy = t.projects.settiny.calculator;
  const intl = LOCALES[useLocale()].intl;
  const id = useId();
  const [dpi, setDpi] = useState('800');
  const [sensitivity, setSensitivity] = useState('1.25');

  const dpiValue = parse(dpi);
  const sensitivityValue = parse(sensitivity);
  const edpi = dpiValue && sensitivityValue ? dpiValue * sensitivityValue : null;
  // Inches of mouse travel for 360 degrees, then centimetres.
  const cm360 = edpi ? (360 / (edpi * CS2_YAW)) * 2.54 : null;
  const format = (value: number | null, digits: number) =>
    value === null ? '–' : new Intl.NumberFormat(intl, { maximumFractionDigits: digits }).format(value);

  return (
    <div className={cn(cell, 'flex flex-col gap-6')}>
      <div>
        <h4 className="text-base font-medium tracking-[-0.015em]">{copy.title}</h4>
        <p className="text-muted-foreground mt-1 text-sm/6 text-pretty">{copy.text}</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor={`${id}-dpi`}>{copy.dpi}</Label>
          <Input
            id={`${id}-dpi`}
            inputMode="numeric"
            autoComplete="off"
            value={dpi}
            onChange={(event) => setDpi(event.target.value)}
            aria-invalid={dpiValue === null ? true : undefined}
            className="mt-2 h-10 tabular-nums"
          />
        </div>
        <div>
          <Label htmlFor={`${id}-sensitivity`}>{copy.sensitivity}</Label>
          <Input
            id={`${id}-sensitivity`}
            inputMode="decimal"
            autoComplete="off"
            value={sensitivity}
            onChange={(event) => setSensitivity(event.target.value)}
            aria-invalid={sensitivityValue === null ? true : undefined}
            className="mt-2 h-10 tabular-nums"
          />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-px border border-indigo-500/30 bg-indigo-500/30" aria-live="polite">
        <div className="bg-[color-mix(in_srgb,var(--color-indigo-500)_8%,var(--background))] px-4 py-3">
          <dt className="text-muted-foreground text-xs font-medium">{copy.edpi}</dt>
          <dd className="mt-1 text-2xl font-medium tracking-[-0.03em] text-indigo-600 tabular-nums dark:text-indigo-400">
            {format(edpi, 0)}
          </dd>
        </div>
        <div className="bg-[color-mix(in_srgb,var(--color-indigo-500)_8%,var(--background))] px-4 py-3">
          <dt className="text-muted-foreground text-xs font-medium">{copy.cm360}</dt>
          <dd className="mt-1 text-2xl font-medium tracking-[-0.03em] tabular-nums">{format(cm360, 1)}</dd>
        </div>
      </dl>
      <p className="text-muted-foreground -mt-3 text-xs">{copy.cm360Help}</p>
    </div>
  );
}

export function Settiny({ project }: { project: FeaturedProject }) {
  const t = useMessages();
  const copy = t.projects.settiny;

  return (
    <>
      <Cells columns={2} from="lg">
        <div className={cn(cell, 'relative isolate flex flex-col gap-6 overflow-hidden')}>
          {/* A soft wash of Settiny's indigo behind the copy. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_70%_at_0%_0%,color-mix(in_oklch,var(--color-indigo-500)_16%,transparent),transparent_70%)]"
          />

          <p className="flex items-center gap-4 text-xs font-medium">
            <LiveBadge />
            <span className="text-muted-foreground">{project.host}</span>
          </p>

          <div>
            <h3 className="text-muted-foreground text-sm font-medium">
              <span className="text-foreground">{project.name}</span>
            </h3>
            <p className="mt-3 text-[2rem]/[1.1] font-medium tracking-[-0.04em] text-balance sm:text-[2.5rem]/[1.05]">
              {copy.tagline}
            </p>
          </div>

          <p className="text-muted-foreground max-w-xl text-base/7 text-pretty">{copy.intro}</p>

          {project.games && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground mr-1 text-xs font-medium">{copy.games}</span>
              {project.games.map((game) => (
                <span
                  key={game}
                  className="border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300"
                >
                  {game}
                </span>
              ))}
            </div>
          )}

          <div className="mt-auto flex flex-wrap gap-3 pt-2">
            <Button asChild className="bg-indigo-600 text-white hover:bg-indigo-500">
              <a href={project.url} target="_blank" rel="noopener noreferrer">
                {t.projects.visit}
                <span className="sr-only"> {t.common.opensInNewTab}</span>
                <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
              </a>
            </Button>
            {project.browseUrl && (
              <Button variant="outline" asChild>
                <a href={project.browseUrl} target="_blank" rel="noopener noreferrer">
                  {copy.browsePlayers}
                  <span className="sr-only"> {t.common.opensInNewTab}</span>
                  <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
                </a>
              </Button>
            )}
          </div>
        </div>

        <Calculator />
      </Cells>

      <Cells as="ul" columns={copy.features.length} from="md">
        {copy.features.map(({ title, text }, index) => {
          const Icon = FEATURE_ICONS[index] ?? Crosshair;

          return (
            <li key={title} className={cell}>
              <Icon className="size-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <h4 className="mt-8 text-sm font-medium">{title}</h4>
              <p className="text-muted-foreground mt-2 text-sm/6 text-pretty">{text}</p>
            </li>
          );
        })}
      </Cells>
    </>
  );
}
