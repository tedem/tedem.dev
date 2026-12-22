import { cell, Cells } from '@/components/site/cells';
import { HomeSection } from '@/components/site/home/section';
import Metadata from '@/components/site/metadata';
import {
  ExternalButton,
  StoryClose,
  StoryCraft,
  StoryIntro,
  StoryProblem,
  StoryScene,
  type Tone,
} from '@/components/site/product-story';
import { AimPreview } from '@/components/site/projects/settiny-aim';
import { FEATURED_PROJECTS, projectUrl } from '@/content/projects';
import { useLocale, useMessages } from '@/i18n';
import { ArrowUpRight, Globe, ShieldCheck, UserRound, Users, type LucideIcon } from 'lucide-react';

/*
 * /projects/settiny: Settiny's story, for someone deciding whether to hire its maker. What
 * it is, a piece of it to try and how far it has come, the problem it answers, what 2.x
 * brought, how the move to 2.0 was done, then the way to the next story. Every claim
 * is one settiny.com or its repository bears out; the copy is in i18n/messages (productPages).
 */

const PROJECT = FEATURED_PROJECTS.find((project) => project.key === 'settiny')!;
const NEXT = FEATURED_PROJECTS.find((project) => project.key === 'alpine')!;

const TONE: Tone = {
  text: 'text-settiny',
  button: 'bg-settiny-primary text-settiny-primary-foreground hover:bg-settiny-primary/85',
  border: 'border-settiny/30',
  wash: 'var(--settiny)',
};

/** One icon per item of productPages.settiny.release.items. */
const RELEASE_ICONS: readonly LucideIcon[] = [UserRound, Users, Globe, ShieldCheck];

/** What 2.0 is built with, as the tools name themselves. */
const STACK = ['Laravel', 'Inertia', 'React', 'Tailwind CSS', 'PostgreSQL', 'Cloudflare'] as const;

/** The way to the rest of Settiny's tools. */
function MoreTools() {
  const t = useMessages();

  return (
    <a
      href={projectUrl(PROJECT, useLocale(), '/tools')}
      target="_blank"
      rel="noopener noreferrer"
      className="link-slide touch-hit text-foreground font-medium"
    >
      {t.projects.settiny.calculator.moreTools}
      <span className="sr-only"> {t.common.opensInNewTab}</span>
      <ArrowUpRight className="ml-1 inline size-3 align-[-0.125em] lg:size-4" aria-hidden="true" />
    </a>
  );
}

function Release() {
  const copy = useMessages().productPages.settiny.release;

  return (
    <HomeSection id="release" eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <Cells as="ul" columns={copy.items.length} from="lg" className="sm:grid-cols-2">
        {copy.items.map(({ title, text }, index) => {
          const Icon = RELEASE_ICONS[index] ?? UserRound;

          return (
            <li key={title} className={cell}>
              <Icon className="text-settiny size-5" aria-hidden="true" />
              <h3 className="mt-8 text-lg/[1.35] font-medium tracking-[-0.02em]">{title}</h3>
              <p className="text-muted-foreground mt-2 text-sm/6 text-pretty">{text}</p>
            </li>
          );
        })}
      </Cells>
    </HomeSection>
  );
}

export default function SettinyPage() {
  const t = useMessages();
  const locale = useLocale();
  const copy = t.productPages.settiny;

  return (
    <>
      <Metadata title={`${PROJECT.name}: ${copy.title}`} description={copy.description} products={[PROJECT]} />

      <StoryIntro
        project={PROJECT}
        tone={TONE}
        title={copy.title}
        lead={copy.lead}
        actions={
          <>
            <ExternalButton href={projectUrl(PROJECT, locale)} className={TONE.button}>
              {t.projects.visit}
              <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
            </ExternalButton>
            {PROJECT.browsePath && (
              <ExternalButton href={projectUrl(PROJECT, locale, PROJECT.browsePath)} variant="outline">
                {t.projects.settiny.browsePlayers}
                <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
              </ExternalButton>
            )}
          </>
        }
        scene={
          <StoryScene>
            <AimPreview tools={<MoreTools />} />
          </StoryScene>
        }
      />
      <StoryProblem
        label={copy.figuresLabel}
        figures={t.projects.settiny.stats}
        problem={copy.problem}
        solution={copy.solution}
        tone={TONE}
      />
      <Release />
      <StoryCraft copy={copy.craft} stack={STACK} />
      <StoryClose next={NEXT} />
    </>
  );
}
