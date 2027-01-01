import { cell } from '@/components/site/cells';
import { GUTTER, PAGE_BOTTOM } from '@/components/site/container';
import Metadata from '@/components/site/metadata';
import PageIntro from '@/components/site/page-intro';
import { ReleaseForm } from '@/components/site/workshop/release-form';
import { Road, type Stages } from '@/components/site/workshop/road';
import { WORDMARK } from '@/content/profile';
import { FEATURED_PROJECTS, type FeaturedProjectKey } from '@/content/projects';
import { formatPostDate, useLocale, useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import type { WorkshopNote } from '@/types';
import { useRef, useState } from 'react';

/*
 * /workshop: how far each project is on its way from an idea to a product, a journal of what was
 * done lately, once it has a note, and a form for those who want to hear when one is out. The
 * owner moves the projects and writes the journal in the admin
 * (App\Http\Controllers\Admin\WorkshopController); names and icons come from content/projects.ts.
 */

function Journal({ notes }: { notes: readonly WorkshopNote[] }) {
  const copy = useMessages().workshop.journal;
  const locale = useLocale();

  return (
    <section aria-labelledby="journal-title" className={cell}>
      <h2 id="journal-title" className="text-2xl/8 font-medium tracking-[-0.03em]">
        {copy.title}
      </h2>
      <p className="text-muted-foreground mt-3 text-sm/6 text-pretty">{copy.text}</p>

      <ol role="list" className="mt-6">
        {notes.map(({ id, project, body, date }) => {
          const about = FEATURED_PROJECTS.find(({ key }) => key === project);

          return (
            <li key={id} className="border-border flex items-center gap-3 border-t py-3 last:pb-0">
              {about?.icon ? (
                <img src={about.icon} alt="" className="size-12 shrink-0" />
              ) : (
                <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center">
                  <span className="bg-foreground text-background flex size-10 items-center justify-center rounded-md text-sm">
                    {'//.'}
                  </span>
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-base/6 font-medium tracking-[-0.01em] text-pretty wrap-anywhere">{body}</p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {about?.name ?? WORDMARK} · <time dateTime={date}>{formatPostDate(date, locale)}</time>
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default function WorkshopPage({ stages, notes }: { stages: Stages; notes: WorkshopNote[] }) {
  const t = useMessages();
  const copy = t.workshop;
  const written = notes.length > 0;
  const upcoming = FEATURED_PROJECTS.map(({ key }) => key).filter((key) => stages[key] !== 'live');
  const [picked, setPicked] = useState<FeaturedProjectKey | null>(upcoming.at(0) ?? null);
  const field = useRef<HTMLInputElement>(null);
  // One that went live in the meantime isn't replaced by another: The address would go on its list.
  const project = picked && upcoming.includes(picked) ? picked : null;

  /** From a project on the road to the form under it, with that project chosen. */
  const pick = (key: FeaturedProjectKey) => {
    setPicked(key);
    field.current?.focus({ preventScroll: true });
    field.current?.scrollIntoView({
      block: 'center',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  };

  return (
    <>
      <Metadata title={t.nav.workshop} description={copy.description} />
      <PageIntro title={copy.title} lead={copy.description} />

      <div className={cn('grid gap-3 md:gap-4', GUTTER, PAGE_BOTTOM)}>
        <Road stages={stages} onPick={pick} />
        {/* Side by side when there are both; either alone takes the whole width. */}
        {(written || upcoming.length > 0) && (
          <div
            className={cn(
              'grid gap-3 md:gap-4',
              written && upcoming.length > 0 && 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]',
            )}
          >
            {written && <Journal notes={notes} />}
            {upcoming.length > 0 && (
              <ReleaseForm ref={field} upcoming={upcoming} project={project} onProject={setPicked} wide={!written} />
            )}
          </div>
        )}
      </div>
    </>
  );
}
