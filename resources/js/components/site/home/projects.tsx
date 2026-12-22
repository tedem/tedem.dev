import { CodeText } from '@/components/site/code-text';
import { Group } from '@/components/site/home/group';
import { type Product, ProductItem } from '@/components/site/home/product-item';
import { cell, CellLabel, Cells, HomeSection } from '@/components/site/home/section';
import { LiveBadge, RepositoryCell } from '@/components/site/project-cells';
import { Button } from '@/ui/button';
import { SOCIALS } from '@/content/profile';
import { FEATURED_PROJECTS, type FeaturedProject, projectUrl } from '@/content/projects';
import { useLocale, useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import type { GitHubRepository } from '@/types';
import { Link } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

const COLUMNS = 3;

/** The product the section leads with; the others follow it in a group. */
const LEAD = FEATURED_PROJECTS.find((project) => project.key === 'settiny');
const OTHERS = FEATURED_PROJECTS.filter((project): project is Product => project.key !== 'settiny');

const GITHUB = SOCIALS.find((social) => social.label === 'GitHub');

/**
 * The grid has two columns on a tablet and three from lg. A last product that would sit alone
 * on its row takes the whole row, instead of leaving empty places next to it.
 */
const LONE_OF_TWO = OTHERS.length % 2 === 1;
const LONE_OF_THREE = OTHERS.length % COLUMNS === 1;

/** Cells that fill the last row of a grid of `count` from lg, so no rule is left open. */
function Filler({ count }: { count: number }) {
  const open = (COLUMNS - (count % COLUMNS)) % COLUMNS;

  return open > 0 ? <li aria-hidden="true" className="max-lg:hidden" style={{ gridColumn: `span ${open}` }} /> : null;
}

/**
 * Settiny, the product with the most people on it, as the section's lead: what it is and
 * how far it has come in figures, in its own sage, with the way in and to its story
 * (/projects/settiny). The full showcase, with its calculator, is on /projects.
 */
function Lead({ project }: { project: FeaturedProject }) {
  const t = useMessages();
  const locale = useLocale();
  const routes = useRoutes();
  const copy = t.projects.settiny;

  return (
    <Cells columns={2} from="lg">
      <div className={cn(cell, 'relative isolate flex flex-col gap-6 overflow-hidden')}>
        {/* A soft wash of Settiny's sage behind the copy, as on /projects. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_70%_at_0%_0%,color-mix(in_oklab,var(--settiny)_22%,transparent),transparent_70%)]"
        />

        <p className="flex items-center gap-4 text-xs font-medium">
          <LiveBadge />
          <span className="text-muted-foreground">{project.host}</span>
        </p>

        <div>
          <h3 className="flex items-center gap-2.5 text-sm font-medium">
            {/* The site's own icon; decorative, as its name follows. */}
            {project.icon && <img src={project.icon} alt="" width={40} height={40} className="-my-1 -ml-1 size-10" />}
            {project.name}
          </h3>
          <p className="mt-3 text-[min(2rem,9.5vw)]/[1.1] font-medium tracking-[-0.04em] text-balance sm:text-[2.5rem]/[1.05]">
            {copy.tagline}
          </p>
        </div>

        <p className="text-muted-foreground max-w-xl text-base/7 text-pretty">
          <CodeText>{t.projects.items[project.key].summary}</CodeText>
        </p>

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
        </div>
      </div>

      {/* The figures, one per row, ruled like the cells around them. Each label comes first
          for assistive tech and is drawn under its number. */}
      <dl className="grid gap-3 md:gap-4">
        {copy.stats.map(({ value, label }) => (
          <div
            key={label}
            className={cn(
              cell,
              // On a phone, number and label share a line, so the figures stay short.
              'flex flex-row-reverse items-baseline justify-end gap-x-3 gap-y-1 max-lg:flex-wrap-reverse max-lg:py-4 lg:flex-col-reverse lg:items-start lg:justify-start lg:gap-2',
            )}
          >
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd className="text-settiny text-2xl/none font-medium tracking-[-0.04em] tabular-nums lg:text-[2.5rem]/[1]">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </Cells>
  );
}

/**
 * The owner's products, Settiny first and large, the rest in a row; then the newest GitHub
 * repositories (HomeController sends two) on a strip of their own, so code and products do
 * not blur together. Everything else is on /projects.
 */
export default function Projects({ repositories }: { repositories: readonly GitHubRepository[] }) {
  const t = useMessages();
  const routes = useRoutes();

  return (
    <HomeSection
      id="projects"
      eyebrow={t.nav.projects}
      title={t.projects.homeTitle}
      description={t.projects.homeDescription}
      action={
        <Button variant="outline" asChild>
          <Link prefetch href={routes.projects().url}>
            {t.projects.allProjects}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      }
    >
      {LEAD && <Lead project={LEAD} />}

      <Group className="md:[--columns:2] lg:[--columns:3]">
        {OTHERS.map((project, index) => {
          const last = index === OTHERS.length - 1;

          return (
            <ProductItem
              key={project.key}
              project={project}
              wide={last && LONE_OF_TWO && LONE_OF_THREE}
              // Cards that come into view together draw one after the other.
              wait={(index % COLUMNS) * 120}
              className={cn(
                last && LONE_OF_TWO && 'md:max-lg:col-span-full',
                last && LONE_OF_THREE && 'lg:col-span-full',
              )}
            />
          );
        })}
      </Group>

      {repositories.length > 0 && (
        <Cells as="ul" columns={COLUMNS} from="lg" className="md:grid-cols-2">
          {/* On a tablet the text takes a row of its own when that leaves the repositories in pairs. */}
          <li className={cn(cell, 'flex flex-col gap-3', repositories.length % 2 === 0 && 'md:max-lg:col-span-full')}>
            <CellLabel>{t.projects.openSource}</CellLabel>
            <p className="text-muted-foreground text-sm/6 text-pretty">{t.projects.openSourceText}</p>
            {GITHUB && (
              <a
                href={GITHUB.href}
                target="_blank"
                rel="noopener noreferrer"
                className="link-slide touch-hit mt-auto self-start pt-4 text-sm font-medium"
              >
                {t.projects.allOnGitHub}
                <span className="sr-only"> {t.common.opensInNewTab}</span>
                <ArrowUpRight className="ml-0.5 inline size-3.5 align-[-0.125em]" aria-hidden="true" />
              </a>
            )}
          </li>
          {repositories.map((repository) => (
            <RepositoryCell key={repository.name} repository={repository} />
          ))}
          <Filler count={repositories.length + 1} />
        </Cells>
      )}
    </HomeSection>
  );
}
