import { cell, Cells, HomeSection } from '@/components/site/home/section';
import { Button } from '@/components/ui/button';
import { CAREER_START, yearsSince } from '@/content/profile';
import { useOwnerTime } from '@/hooks/use-owner-time';
import { useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { AppWindow, ArrowRight, Gamepad2, Globe, Monitor, Smartphone, type LucideIcon } from 'lucide-react';

/** One icon per platform, in the order of profile.focusAreas: web, mobile, games, desktop. */
const ICONS: readonly LucideIcon[] = [Globe, Smartphone, Gamepad2, Monitor];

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
      <Cells as="ul" columns={areas.length}>
        {areas.map(({ label, value }, index) => {
          const Icon = ICONS[index] ?? AppWindow;

          return (
            <li key={label} className={cell}>
              <Icon className="text-subtle size-5" aria-hidden="true" />
              <h4 className="mt-10 text-base font-medium tracking-[-0.015em]">{label}</h4>
              <p className="text-muted-foreground mt-2 text-sm/6 text-pretty">{value}</p>
            </li>
          );
        })}
      </Cells>
      <Cells columns={1}>
        <p className={cn(cell, 'text-muted-foreground py-5 text-sm/6 text-pretty')}>{t.aboutSection.foundation}</p>
      </Cells>
    </HomeSection>
  );
}
