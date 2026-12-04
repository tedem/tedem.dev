import { Cells, HomeSection } from '@/components/site/home/section';
import { ProductCell, RepositoryCell } from '@/components/site/project-cells';
import { Button } from '@/components/ui/button';
import { FEATURED_PROJECTS } from '@/content/projects';
import { useMessages, useRoutes } from '@/i18n';
import type { GitHubRepository } from '@/types';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';

const COLUMNS = 3;

/**
 * The owner's products, then the newest GitHub repositories (HomeController sends two), in
 * one row of cells; the rest is on /projects.
 */
export default function Projects({ repositories }: { repositories: readonly GitHubRepository[] }) {
  const t = useMessages();
  const routes = useRoutes();
  const count = FEATURED_PROJECTS.length + repositories.length;
  const open = (COLUMNS - (count % COLUMNS)) % COLUMNS;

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
      <Cells as="ul" columns={COLUMNS}>
        {FEATURED_PROJECTS.map((project) => (
          <ProductCell key={project.key} project={project} />
        ))}
        {repositories.map((repository) => (
          <RepositoryCell key={repository.name} repository={repository} />
        ))}
        {/* Fills the last row, so no rule is left open. */}
        {open > 0 && (
          <li aria-hidden="true" className="bg-background max-md:hidden" style={{ gridColumn: `span ${open}` }} />
        )}
      </Cells>
    </HomeSection>
  );
}
