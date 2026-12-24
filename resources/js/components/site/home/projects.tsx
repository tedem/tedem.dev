import { Group } from '@/components/site/home/group';
import { ProductItem } from '@/components/site/home/product-item';
import { cell, CellLabel, Cells, HomeSection } from '@/components/site/home/section';
import { RepositoryCell } from '@/components/site/project-cells';
import { Button } from '@/ui/button';
import { SOCIALS } from '@/content/profile';
import { FEATURED_PROJECTS } from '@/content/projects';
import { useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import type { GitHubRepository } from '@/types';
import { Link } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

const COLUMNS = 3;

const GITHUB = SOCIALS.find((social) => social.label === 'GitHub');

/**
 * The grid has two columns on a tablet and three from lg. The last product takes the places its
 * row leaves open, instead of leaving them empty next to it.
 */
const LONE_OF_TWO = FEATURED_PROJECTS.length % 2 === 1;
const LAST_ROW = FEATURED_PROJECTS.length % COLUMNS;

/** Cells that fill the last row of a grid of `count` from lg, so the row stays complete. */
function Filler({ count }: { count: number }) {
  const open = (COLUMNS - (count % COLUMNS)) % COLUMNS;

  return open > 0 ? <li aria-hidden="true" className="max-lg:hidden" style={{ gridColumn: `span ${open}` }} /> : null;
}

/**
 * The owner's products, all alike; then the newest GitHub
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
      <Group className="md:[--columns:2] lg:[--columns:3]">
        {FEATURED_PROJECTS.map((project, index) => {
          const last = index === FEATURED_PROJECTS.length - 1;

          return (
            <ProductItem
              key={project.key}
              project={project}
              wide={last && LAST_ROW > 0}
              // Cards that come into view together draw one after the other.
              wait={(index % COLUMNS) * 120}
              className={cn(
                last && LONE_OF_TWO && 'md:max-lg:col-span-full',
                last && LAST_ROW === 1 && 'lg:col-span-full',
                last && LAST_ROW === 2 && 'lg:col-span-2',
              )}
            />
          );
        })}
      </Group>

      {repositories.length > 0 && (
        <Cells as="ul" columns={COLUMNS} from="lg" className="md:grid-cols-2">
          {/* On a tablet the text takes a row of its own when that leaves the repositories in pairs. */}
          <li className={cn(cell, 'flex flex-col gap-4', repositories.length % 2 === 0 && 'md:max-lg:col-span-full')}>
            <CellLabel>{t.projects.openSource}</CellLabel>
            <p className="text-muted-foreground mt-4 text-sm/6 text-pretty">{t.projects.openSourceText}</p>
            {GITHUB && (
              <a
                href={GITHUB.href}
                target="_blank"
                rel="noopener noreferrer"
                className="link-slide touch-hit mt-auto self-start pt-2 text-sm font-medium"
              >
                {t.projects.allOnGitHub}
                <span className="sr-only"> {t.common.opensInNewTab}</span>
                <ArrowUpRight className="ml-1 inline size-4 align-[-0.1875em]" aria-hidden="true" />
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
