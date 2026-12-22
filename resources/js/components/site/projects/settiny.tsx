import { cell } from '@/components/site/cells';
import { GUTTER } from '@/components/site/container';
import { ProductStatus } from '@/components/site/project-cells';
import { AimPreview, parseNumber, turnLength } from '@/components/site/projects/settiny-aim';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { type FeaturedProject, projectUrl } from '@/content/projects';
import { LOCALES, useLocale, useMessages, useRoutes } from '@/i18n';
import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { ArrowRight, ArrowUpRight, Crosshair, Mouse, type LucideIcon, UserPlus, Wrench } from 'lucide-react';
import { useId, useState } from 'react';

/*
 * Settiny on /projects: one card like the other products', dressed in its own colours (the
 * --settiny tokens in app.css), with what the site compares players by, eDPI and cm/360,
 * played out live on the right (AimPreview). Nothing is loaded from settiny.com; the page only
 * links there, in the visitor's language. The whole story is on /projects/settiny.
 */

/** One icon per feature, in the order of projects.settiny.features. */
const FEATURE_ICONS: readonly LucideIcon[] = [Crosshair, Mouse, UserPlus, Wrench];

/** Each game's tag in its tone on settiny.com; a game without one takes the sage. */
const GAME_TONES: Record<string, string> = {
  'Counter-Strike 2': 'border-settiny-cs/30 bg-settiny-cs/10 text-settiny-cs',
  VALORANT: 'border-settiny-valorant/30 bg-settiny-valorant/10 text-settiny-valorant',
  Fortnite: 'border-settiny-fortnite/30 bg-settiny-fortnite/10 text-settiny-fortnite',
};

/** The way to the rest of Settiny's tools. */
function MoreTools({ project, className }: { project: FeaturedProject; className?: string }) {
  const t = useMessages();

  return (
    <a
      href={projectUrl(project, useLocale(), '/tools')}
      target="_blank"
      rel="noopener noreferrer"
      className={cn('link-slide touch-hit font-medium', className)}
    >
      {t.projects.settiny.calculator.moreTools}
      <span className="sr-only"> {t.common.opensInNewTab}</span>
      <ArrowUpRight className="ml-0.5 inline size-3.5 align-[-0.125em]" aria-hidden="true" />
    </a>
  );
}

/**
 * DPI and sensitivity in, eDPI and the CS2 cm/360 out, as the visitor types. A cell of its
 * own, on Settiny's page; its card has AimPreview (settiny-aim.tsx).
 */
export function Calculator({ project }: { project: FeaturedProject }) {
  const t = useMessages();
  const copy = t.projects.settiny.calculator;
  const locale = useLocale();
  const intl = LOCALES[locale].intl;
  const id = useId();
  const [dpi, setDpi] = useState('800');
  const [sensitivity, setSensitivity] = useState('1.25');

  const dpiValue = parseNumber(dpi);
  const sensitivityValue = parseNumber(sensitivity);
  const edpi = dpiValue && sensitivityValue ? dpiValue * sensitivityValue : null;
  const cm360 = edpi ? turnLength(edpi) : null;
  const format = (value: number | null, digits: number) =>
    value === null ? '–' : new Intl.NumberFormat(intl, { maximumFractionDigits: digits }).format(value);

  const result = 'rounded-2xl bg-[color-mix(in_oklab,var(--settiny)_10%,var(--surface))] px-4 py-3';
  const figure = 'mt-1 text-2xl font-medium tracking-[-0.03em] tabular-nums';

  return (
    <div className={cn(cell, 'flex flex-col gap-6')}>
      <div>
        <h3 className="text-base font-medium tracking-[-0.015em]">{copy.title}</h3>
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

      <dl className="grid grid-cols-2 gap-2" aria-live="polite">
        <div className={result}>
          <dt className="text-muted-foreground text-xs font-medium">{copy.edpi}</dt>
          <dd className={cn(figure, 'text-settiny')}>{format(edpi, 0)}</dd>
        </div>
        <div className={result}>
          <dt className="text-muted-foreground text-xs font-medium">{copy.cm360}</dt>
          <dd className={figure}>{format(cm360, 1)}</dd>
        </div>
      </dl>
      <p className="text-muted-foreground -mt-3 text-xs">{copy.cm360Help}</p>

      <MoreTools project={project} className="mt-auto self-start text-sm" />
    </div>
  );
}

export function Settiny({ project }: { project: FeaturedProject }) {
  const t = useMessages();
  const locale = useLocale();
  const routes = useRoutes();
  const copy = t.projects.settiny;

  return (
    <div data-cells="" className={GUTTER}>
      <article className="card relative isolate grid overflow-hidden lg:grid-cols-2">
        {/* A soft wash of Settiny's sage behind the copy. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(70%_90%_at_0%_0%,color-mix(in_oklab,var(--settiny)_24%,transparent),transparent_70%)]"
        />

        <div className="p-gutter flex flex-col gap-4 md:p-8 xl:p-10">
          <p className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="glass rounded-full px-2.5 py-1">
              <ProductStatus project={project} />
            </span>
            {project.version && (
              <span className="border-settiny/30 text-settiny rounded-full border px-2.5 py-1 tabular-nums">
                {t.projects.version(project.version)}
              </span>
            )}
          </p>
          <h3 className="mt-6 flex items-center gap-3 text-2xl/[1.2] font-medium tracking-[-0.03em]">
            {/* The site's own icon; decorative, as its name follows. Drawn with a margin, like an app's. */}
            {project.icon && <img src={project.icon} alt="" width={56} height={56} className="-my-2 -ml-1.5 size-14" />}
            {project.name}
          </h3>
          <p className="text-muted-foreground max-w-xl text-base/7 text-pretty">
            <span className="text-foreground font-medium">{copy.tagline}</span> {copy.intro}
          </p>
          {project.games && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground mr-1 text-xs font-medium">{copy.games}</span>
              {project.games.map((game) => (
                <span
                  key={game}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-xs font-medium',
                    GAME_TONES[game] ?? 'border-settiny/30 bg-settiny/10 text-settiny',
                  )}
                >
                  {game}
                </span>
              ))}
            </div>
          )}
          <ul className="mt-auto flex flex-wrap gap-2 pt-4" aria-label={project.name}>
            {copy.features.map((feature, index) => {
              const Icon = FEATURE_ICONS[index] ?? Crosshair;

              return (
                <li
                  key={feature}
                  className="bg-muted/60 text-muted-foreground flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
                >
                  <Icon className="text-settiny size-3.5" aria-hidden="true" />
                  {feature}
                </li>
              );
            })}
          </ul>
        </div>

        <div className="glass-rim relative isolate m-2 flex flex-col justify-end overflow-hidden rounded-[1.25rem] [clip-path:inset(0_round_1.25rem)]">
          <AimPreview tools={<MoreTools project={project} className="text-foreground" />}>
            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                className="bg-settiny-primary text-settiny-primary-foreground hover:bg-settiny-primary/85"
              >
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
          </AimPreview>
        </div>
      </article>
    </div>
  );
}
