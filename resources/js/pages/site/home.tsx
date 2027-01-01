import Metadata from '@/components/site/metadata';
import Container, { PAGE_BOTTOM, SECTION_TOP, SIDEBAR_GRID } from '@/components/site/container';
import SideNav from '@/components/site/side-nav';
import { LEGAL_NAME } from '@/content/profile';
import { cn } from '@/lib/utils';
import { useMessages } from '@/i18n';
import Hero from '@/components/site/home/hero';
import About from '@/components/site/home/about';
import Posts from '@/components/site/home/posts';
import Projects from '@/components/site/home/projects';
import Approach from '@/components/site/home/approach';
import { Quotes } from '@/components/site/home/quotes';
import Contact from '@/components/site/home/contact';
import type { GitHubRepository, PostSummary } from '@/types';

/** The section menu in the left column on wide screens, as on laravel.com/cloud. */
function SectionMenu() {
  const t = useMessages();
  const items = [
    { id: 'projects', label: t.nav.projects },
    { id: 'about', label: t.nav.about },
    { id: 'posts', label: t.nav.posts },
    { id: 'approach', label: t.approach.label },
    { id: 'contact', label: t.nav.contact },
  ];

  return (
    <aside className={cn(SECTION_TOP, 'pl-8 max-xl:hidden')}>
      <SideNav label={t.hero.sections} items={items} className="sticky top-28" />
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

      <div className={cn(SIDEBAR_GRID, PAGE_BOTTOM)}>
        <SectionMenu />

        <div className="min-w-0">
          <Projects repositories={repositories} />
          <About />
          <Posts latest={latestPosts} />
          <Approach />
          {/* As far from the sections around it as they are from each other. */}
          <Container className={SECTION_TOP}>
            <Quotes />
          </Container>
          <Contact />
        </div>
      </div>
    </>
  );
}
