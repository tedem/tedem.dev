import Metadata from '@/components/site/metadata';
import { SIDEBAR_GRID } from '@/components/site/container';
import SideNav from '@/components/site/side-nav';
import { LEGAL_NAME } from '@/content/profile';
import { cn } from '@/lib/utils';
import { useMessages } from '@/i18n';
import Hero from '@/components/site/home/hero';
import About from '@/components/site/home/about';
import Posts from '@/components/site/home/posts';
import Projects from '@/components/site/home/projects';
import Approach from '@/components/site/home/approach';
import Contact from '@/components/site/home/contact';
import type { GitHubRepository, PostSummary } from '@/types';

/** The section menu in the left column on wide screens, as on laravel.com/cloud. */
function SectionMenu() {
  const t = useMessages();
  const items = [
    { id: 'about', label: t.nav.about },
    { id: 'projects', label: t.nav.projects },
    { id: 'posts', label: t.nav.posts },
    { id: 'approach', label: t.approach.label },
    { id: 'contact', label: t.nav.contact },
  ];

  return (
    <aside className="border-border border-r px-8 py-20 max-xl:hidden">
      <SideNav label={t.hero.sections} items={items} className="sticky top-36" />
    </aside>
  );
}

export default function HomePage({
  latestPosts,
  repositories,
}: {
  latestPosts: PostSummary[];
  repositories: GitHubRepository[];
}) {
  const t = useMessages();

  return (
    <>
      {/* Name and role before the site name, so search results and link previews say who this is. */}
      <Metadata title={`${LEGAL_NAME} · ${t.profile.headline}`} description={t.profile.lead} />

      <Hero />

      <div className={cn('border-border xl:border-t', SIDEBAR_GRID, 'xl:[&>div>section:first-child]:border-t-0')}>
        <SectionMenu />

        <div className="min-w-0">
          <About />
          <Projects repositories={repositories} />
          <Posts latest={latestPosts} />
          <Approach />
          <Contact />
        </div>
      </div>
    </>
  );
}
