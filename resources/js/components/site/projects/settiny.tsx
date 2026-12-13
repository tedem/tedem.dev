import { cell, Cells } from '@/components/site/cells';
import { LiveBadge } from '@/components/site/project-cells';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type FeaturedProject, projectUrl } from '@/content/projects';
import { LOCALES, useLocale, useMessages, useRoutes } from '@/i18n';
import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { ArrowRight, ArrowUpRight, Crosshair, Mouse, type LucideIcon, UserPlus, Wrench } from 'lucide-react';
import { useId, useState } from 'react';

/*
 * Settiny on /projects, dressed in its own colours (the --settiny tokens in app.css): what 2.0 is, a small working piece of it
 * (the eDPI the site compares players by), and what is on it. Nothing is loaded from
 * settiny.com; the page only links there, in the visitor's language.
 */

/** One icon per feature, in the order of projects.settiny.features. */
const FEATURE_ICONS: readonly LucideIcon[] = [Crosshair, Mouse, UserPlus, Wrench];

/** Each game's tag in its tone on settiny.com; a game without one takes the sage. */
const GAME_TONES: Record<string, string> = {
  'Counter-Strike 2': 'border-settiny-cs/30 bg-settiny-cs/10 text-settiny-cs',
  VALORANT: 'border-settiny-valorant/30 bg-settiny-valorant/10 text-settiny-valorant',
  Fortnite: 'border-settiny-fortnite/30 bg-settiny-fortnite/10 text-settiny-fortnite',
};

/** CS2's degrees per count at sensitivity 1 (its "m_yaw"), for cm/360. */
const CS2_YAW = 0.022;

/** "1,25" or "1.25" -> 1.25; anything that is not a positive number -> null. */
function parse(value: string) {
  const number = Number(value.trim().replace(',', '.'));
  return Number.isFinite(number) && number > 0 ? number : null;
}

/** DPI and sensitivity in, eDPI and the CS2 cm/360 out, as the visitor types. */
export function Calculator({ project }: { project: FeaturedProject }) {
  const t = useMessages();
  const copy = t.projects.settiny.calculator;
  const locale = useLocale();
  const intl = LOCALES[locale].intl;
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

      <dl className="border-settiny/30 bg-settiny/30 grid grid-cols-2 gap-px border" aria-live="polite">
        <div className="bg-[color-mix(in_oklab,var(--settiny)_8%,var(--background))] px-4 py-3">
          <dt className="text-muted-foreground text-xs font-medium">{copy.edpi}</dt>
          <dd className="text-settiny mt-1 text-2xl font-medium tracking-[-0.03em] tabular-nums">{format(edpi, 0)}</dd>
        </div>
        <div className="bg-[color-mix(in_oklab,var(--settiny)_8%,var(--background))] px-4 py-3">
          <dt className="text-muted-foreground text-xs font-medium">{copy.cm360}</dt>
          <dd className="mt-1 text-2xl font-medium tracking-[-0.03em] tabular-nums">{format(cm360, 1)}</dd>
        </div>
      </dl>
      <p className="text-muted-foreground -mt-3 text-xs">{copy.cm360Help}</p>

      <a
        href={projectUrl(project, locale, '/tools')}
        target="_blank"
        rel="noopener noreferrer"
        className="link-slide mt-auto self-start text-sm font-medium"
      >
        {copy.moreTools}
        <span className="sr-only"> {t.common.opensInNewTab}</span>
        <ArrowUpRight className="ml-0.5 inline size-3.5 align-[-0.125em]" aria-hidden="true" />
      </a>
    </div>
  );
}

export function Settiny({ project }: { project: FeaturedProject }) {
  const t = useMessages();
  const locale = useLocale();
  const routes = useRoutes();
  const copy = t.projects.settiny;

  return (
    <>
      <Cells columns={2} from="lg">
        <div className={cn(cell, 'relative isolate flex flex-col gap-6 overflow-hidden')}>
          {/* A soft wash of Settiny's sage behind the copy. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_70%_at_0%_0%,color-mix(in_oklab,var(--settiny)_16%,transparent),transparent_70%)]"
          />

          <p className="flex items-center gap-4 text-xs font-medium">
            <LiveBadge />
            <span className="text-muted-foreground">{project.host}</span>
            {project.version && (
              <span className="border-settiny/30 text-settiny border px-1.5 py-0.5 tabular-nums">
                {t.projects.version(project.version)}
              </span>
            )}
          </p>

          <div>
            <h3 className="text-muted-foreground flex items-center gap-2.5 text-sm font-medium">
              {/* The site's own icon; decorative, as its name follows. Drawn with a margin, like an app's. */}
              {project.icon && <img src={project.icon} alt="" width={40} height={40} className="-my-1 -ml-1 size-10" />}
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
                  className={cn(
                    'border px-2.5 py-1 text-xs font-medium',
                    GAME_TONES[game] ?? 'border-settiny/30 bg-settiny/10 text-settiny',
                  )}
                >
                  {game}
                </span>
              ))}
            </div>
          )}

          <div className="mt-auto flex flex-wrap gap-3 pt-2">
            <Button asChild className="bg-settiny-primary text-settiny-primary-foreground hover:bg-settiny-primary/85">
              <a href={projectUrl(project, locale)} target="_blank" rel="noopener noreferrer">
                {t.projects.visit}
                <span className="sr-only"> {t.common.opensInNewTab}</span>
                <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
              </a>
            </Button>
            <Button variant="outline" asChild>
              <Link prefetch href={routes.projectsSettiny().url}>
                {t.projects.readStory}
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Link>
            </Button>
            {project.browsePath && (
              <Button variant="outline" asChild>
                <a href={projectUrl(project, locale, project.browsePath)} target="_blank" rel="noopener noreferrer">
                  {copy.browsePlayers}
                  <span className="sr-only"> {t.common.opensInNewTab}</span>
                  <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
                </a>
              </Button>
            )}
          </div>
        </div>

        <Calculator project={project} />
      </Cells>

      <Cells as="ul" columns={copy.features.length} from="md">
        {copy.features.map(({ title, text }, index) => {
          const Icon = FEATURE_ICONS[index] ?? Crosshair;

          return (
            <li key={title} className={cell}>
              <Icon className="text-settiny size-5" aria-hidden="true" />
              <h4 className="mt-8 text-sm font-medium">{title}</h4>
              <p className="text-muted-foreground mt-2 text-sm/6 text-pretty">{text}</p>
            </li>
          );
        })}
      </Cells>
    </>
  );
}
