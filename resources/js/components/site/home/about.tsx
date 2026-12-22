import { Group, groupItem, groupRow } from '@/components/site/home/group';
import { cell, Cells, HomeSection } from '@/components/site/home/section';
import { Button } from '@/ui/button';
import { CAREER_START, yearsSince } from '@/content/profile';
import { useOwnerTime } from '@/hooks/use-owner-time';
import { useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import {
  AppWindow,
  ArrowRight,
  DraftingCompass,
  Gamepad2,
  Globe,
  Monitor,
  Smartphone,
  type LucideIcon,
} from 'lucide-react';

/** One icon per platform, in the order of profile.focusAreas: web, mobile, games, desktop, 3D. */
export const ICONS: readonly LucideIcon[] = [Globe, Smartphone, Gamepad2, Monitor, DraftingCompass];

/**
 * A color per platform, for its icon's tile and the light behind the card: color in the
 * content, as Liquid Glass asks, and told apart by lightness too, not hue alone.
 */
export const TINTS = [
  'text-sky-600 bg-sky-500/12 dark:text-sky-300 [--glow:var(--color-sky-500)]',
  'text-emerald-600 bg-emerald-500/12 dark:text-emerald-300 [--glow:var(--color-emerald-500)]',
  'text-orange-600 bg-orange-500/12 dark:text-orange-300 [--glow:var(--color-orange-500)]',
  'text-violet-600 bg-violet-500/12 dark:text-violet-300 [--glow:var(--color-violet-500)]',
  'text-pink-600 bg-pink-500/12 dark:text-pink-300 [--glow:var(--color-pink-500)]',
];

/** The last area is no software: it has a row of its own, under the four that are. */
export const isApart = (index: number) => index === ICONS.length - 1;

/**
 * What the owner builds, one cell per platform, set like the approach steps further down,
 * with what stands behind every one of them on a line under the cells. The rest (bio,
 * details, stack) lives on /about, which the section links to.
 */
export default function About() {
  const t = useMessages();
  const routes = useRoutes();
  const areas = t.profile.focusAreas;
  const { now } = useOwnerTime();
  const years = yearsSince(CAREER_START, now ?? new Date());

  return (
    <HomeSection
      id="about"
      eyebrow={t.nav.about}
      title={t.aboutSection.title}
      description={<span suppressHydrationWarning>{t.aboutSection.description(years)}</span>}
      action={
        <Button variant="outline" asChild>
          <Link href={routes.about().url}>
            {t.nav.about}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      }
    >
      <h3 className="sr-only">{t.aboutSection.whatIDo}</h3>
      <Group className="md:[--columns:2] min-[90rem]:[--columns:4]">
        {areas.map(({ label, value }, index) => {
          const Icon = ICONS[index] ?? AppWindow;
          const tint = TINTS[index] ?? TINTS[0];
          const apart = isApart(index);

          return (
            <li key={label} className={cn(groupItem, groupRow, apart ? 'md:col-span-full md:gap-y-0.5' : 'md:block')}>
              {/* The platform's color, as a soft light in the card's corner. */}
              <span
                aria-hidden="true"
                className={cn(
                  tint,
                  'pointer-events-none absolute -top-16 -right-16 -z-10 size-40 rounded-full bg-(--glow) opacity-[0.12] blur-3xl max-md:hidden dark:opacity-20',
                )}
              />
              <span
                aria-hidden="true"
                className={cn(
                  tint,
                  'flex size-10 items-center justify-center rounded-xl max-md:self-start md:size-11 md:rounded-2xl',
                  apart ? 'row-span-2' : 'max-md:row-span-2',
                )}
              >
                <Icon className="size-5" />
              </span>
              <h4
                className={cn(
                  'text-base/6 font-medium tracking-[-0.02em] md:text-lg',
                  apart ? 'col-span-2' : 'max-md:col-span-2 md:mt-10',
                )}
              >
                {label}
              </h4>
              <p
                className={cn(
                  'text-muted-foreground text-sm/5 text-pretty max-md:mt-0.5 md:text-sm/6',
                  apart ? 'col-span-2' : 'max-md:col-span-2 md:mt-2',
                )}
              >
                {value}
              </p>
            </li>
          );
        })}
      </Group>
      <Cells columns={1}>
        <p className={cn(cell, 'text-muted-foreground py-5 text-sm/6 text-pretty md:py-6')}>
          {t.aboutSection.foundation}
        </p>
      </Cells>
    </HomeSection>
  );
}
