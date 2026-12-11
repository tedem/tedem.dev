import indexDark from '@/../images/projects/alpine/index-dark.jpg';
import indexLight from '@/../images/projects/alpine/index.jpg';
import phoneDark from '@/../images/projects/alpine/mobile-dark.jpg';
import { cell, Cells } from '@/components/site/cells';
import { HomeSection } from '@/components/site/home/section';
import Metadata from '@/components/site/metadata';
import {
  ExternalButton,
  StoryClose,
  StoryCraft,
  StoryIntro,
  StoryProblem,
  type Tone,
} from '@/components/site/product-story';
import { FEATURED_PROJECTS } from '@/content/projects';
import { useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import { ArrowUpRight, Check } from 'lucide-react';

/*
 * /projects/alpine: Alpine's story, built like Settiny's (components/site/product-story.tsx).
 * What it is, the problem it answers, the theme on three screens, the editions with their
 * checkouts, how it was built, and a few lines of its stylesheet. Every claim is one its
 * repository (README, CHANGELOG) bears out; the screenshots are its README's, made on a test
 * board with sample members.
 */

const PROJECT = FEATURED_PROJECTS.find((project) => project.key === 'alpine')!;

const TONE: Tone = {
  text: 'text-alpine',
  button: 'bg-alpine text-alpine-foreground hover:bg-alpine/90',
  border: 'border-alpine/30',
  wash: 'var(--alpine)',
};

/** What Alpine is made of, as the tools name themselves. */
const STACK = ['MyBB 1.8', 'PHP', 'Tailwind CSS', 'JavaScript'] as const;

/** The example from Alpine's README: re-coloring the theme in alpine-custom.css. */
const CUSTOM_CSS = `:root {
  --color-primary-600: #2563eb;
  --radius: 0.375rem;
}

.dark {
  --background: #000;
}`;

/** A screenshot in a cell, framed by a hairline, loaded when it comes near. */
function Shot({
  src,
  alt,
  width,
  height,
  className,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
}) {
  return (
    <figure className={cn(cell, 'flex items-start justify-center', className)}>
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        className="border-border h-auto w-full border shadow-sm"
      />
    </figure>
  );
}

function Gallery() {
  const copy = useMessages().productPages.alpine.gallery;

  return (
    <HomeSection id="screens" eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <Cells columns={3} from="lg">
        <Shot src={indexLight} alt={copy.light} width={1440} height={900} className="lg:col-span-2" />
        <Shot
          src={phoneDark}
          alt={copy.phone}
          width={640}
          height={1385}
          className="lg:row-span-2 lg:items-center [&_img]:max-w-64"
        />
        <Shot src={indexDark} alt={copy.dark} width={1440} height={900} className="lg:col-span-2" />
      </Cells>
    </HomeSection>
  );
}

function Editions() {
  const t = useMessages();
  const copy = t.productPages.alpine.editions;
  // Pro and Pro Max have checkouts; the free edition is downloaded from MyBB Mods.
  const checkout = (name: string) => PROJECT.editions?.find((edition) => edition.name === name)?.url;

  return (
    <HomeSection id="editions" eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <Cells as="ul" columns={copy.tiers.length} from="md">
        {copy.tiers.map(({ name, items }, index) => {
          const url = checkout(name);
          const top = index === copy.tiers.length - 1;

          return (
            <li key={name} className={cn(cell, 'flex flex-col gap-6')}>
              <h3 className={cn('text-lg font-medium tracking-[-0.02em]', top && TONE.text)}>{name}</h3>
              <ul className="flex flex-col gap-2.5">
                {items.map((item) => (
                  <li key={item} className="flex gap-2.5 text-sm/6">
                    <Check className={cn('mt-1 size-4 shrink-0', TONE.text)} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <ExternalButton
                href={url ?? PROJECT.url}
                variant={top ? undefined : 'outline'}
                className={cn('mt-auto self-start', top && TONE.button)}
              >
                {url ? t.projects.buy(name) : t.projects.onMyBBMods}
                <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
              </ExternalButton>
            </li>
          );
        })}
      </Cells>
    </HomeSection>
  );
}

export default function AlpinePage() {
  const t = useMessages();
  const copy = t.productPages.alpine;

  return (
    <>
      <Metadata title={`${PROJECT.name}: ${copy.title}`} description={copy.description} products={[PROJECT]} />

      <StoryIntro
        project={PROJECT}
        tone={TONE}
        title={copy.title}
        lead={copy.lead}
        actions={
          <ExternalButton href={PROJECT.url} className={TONE.button}>
            {t.projects.onMyBBMods}
            <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
          </ExternalButton>
        }
      />
      <StoryProblem
        label={copy.figuresLabel}
        figures={copy.figures}
        problem={copy.problem}
        solution={copy.solution}
        tone={TONE}
      />
      <Gallery />
      <Editions />
      <StoryCraft copy={copy.craft} stack={STACK} />
      <StoryClose title={copy.cta.title} text={copy.cta.text}>
        <div className={cn(cell, 'flex flex-col gap-6')}>
          <div>
            <h3 className="text-base font-medium tracking-[-0.015em]">{copy.customize.title}</h3>
            <p className="text-muted-foreground mt-1 text-sm/6 text-pretty">{copy.customize.text}</p>
          </div>
          <pre className="border-border bg-muted/40 overflow-x-auto border p-4 font-mono text-xs/5">
            <code>{CUSTOM_CSS}</code>
          </pre>
        </div>
      </StoryClose>
    </>
  );
}
