import { AssemblingImage } from '@/components/site/assembling-image';
import flarumIndex from '@/../images/projects/alpine/flarum-index.webp';
import flarumPhone from '@/../images/projects/alpine/flarum-mobile-dark.webp';
import index from '@/../images/projects/alpine/index-latest.webp';
import phoneDark from '@/../images/projects/alpine/mobile-dark.webp';
import { GitHub } from '@/components/shared/icons/brands';
import { cell, Cells } from '@/components/site/cells';
import { CodeText } from '@/components/site/code-text';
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
import { AlpineSplit } from '@/components/site/projects/alpine-split';
import { mailtoWithSubject } from '@/content/profile';
import { FEATURED_PROJECTS } from '@/content/projects';
import { useLocale, useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import { Button } from '@/ui/button';
import { ArrowUpRight, Check, Mail } from 'lucide-react';

/*
 * /projects/alpine: Alpine's story, built like Settiny's (components/site/product-story.tsx).
 * One theme for two forums: what it is, its light and dark side by side, the problem it
 * answers, the MyBB theme on a computer and a phone, its editions with their checkouts, the Flarum 2 version with its own
 * editions, how it was built, and a few lines of its stylesheet. Every claim is one the
 * repositories (tedem/mybb-alpine and tedem/flarum-alpine: README, CHANGELOG) bear out; the
 * screenshots are those of the showcase pages (public/showcase/alpine), made on a sample forum
 * about hiking. The pair in AlpineSplit is older, as the new light and dark ones show different
 * parts of the page.
 */

const PROJECT = FEATURED_PROJECTS.find((project) => project.key === 'alpine')!;
const NEXT = FEATURED_PROJECTS.find((project) => project.key === 'settiny')!;
const FLARUM = PROJECT.siblings?.find((sibling) => sibling.platform === 'Flarum 2');

const TONE: Tone = {
  text: 'text-alpine',
  button: 'bg-alpine text-alpine-foreground hover:bg-alpine/90',
  border: 'border-alpine/30',
  wash: 'var(--alpine)',
};

/** What Alpine is made of, as the tools name themselves. */
const STACK = ['MyBB 1.8', 'Flarum 2', 'PHP', 'Tailwind CSS', 'Less', 'JavaScript', 'TypeScript'] as const;

/** The example from Alpine's README: re-coloring the theme in alpine-custom.css. */
const CUSTOM_CSS = `:root {
  --color-primary-600: #2563eb;
  --radius: 0.375rem;
}

.dark {
  --background: #000;
}`;

/**
 * A screenshot in a cell, framed by a hairline, loaded when it comes near. A cropped one
 * (AssemblingImage) nearly fills its card on a phone, the two corners concentric.
 */
function Shot({
  src,
  alt,
  width,
  height,
  crop,
  className,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  crop?: { x: number; y: number };
  className?: string;
}) {
  return (
    <figure className={cn(cell, 'flex items-start justify-center', crop && 'max-md:p-2', className)}>
      <AssemblingImage
        src={src}
        alt={alt}
        width={width}
        height={height}
        crop={crop}
        className={cn('w-full shadow-sm', crop && 'max-md:rounded-[calc(1.75rem-9px)]')}
      />
    </figure>
  );
}

function Gallery() {
  const copy = useMessages().productPages.alpine.gallery;

  return (
    <HomeSection
      id="screens"
      eyebrow={copy.eyebrow}
      title={copy.title}
      description={copy.description}
      action={<ShowcaseButton forum="mybb" platform="MyBB" />}
    >
      <Cells columns={3} from="lg">
        {/* The whole page in light; its dark side is at the top of the story (AlpineSplit). */}
        <Shot
          src={index}
          alt={copy.light}
          width={1440}
          height={900}
          crop={{ x: 80, y: 154 }}
          className="items-center lg:col-span-2"
        />
        <Shot src={phoneDark} alt={copy.phone} width={780} height={1688} className="lg:items-center [&>div]:max-w-64" />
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
              <ul role="list" className="flex flex-col gap-3">
                {items.map((item) => (
                  <li key={item} className="flex gap-3 text-sm/6">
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

/**
 * The button to a forum's showcase page: plain HTML in public/showcase, copied from the theme's
 * own repository, where the theme slides over the forum's standard look.
 */
function ShowcaseButton({ forum, platform }: { forum: 'mybb' | 'flarum'; platform: string }) {
  const copy = useMessages().productPages.alpine;
  const page = useLocale() === 'tr' ? 'tr.html' : '';

  return (
    <ExternalButton href={`/showcase/alpine/${forum}/${page}`} variant="outline">
      {copy.compare(platform)}
      <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
    </ExternalButton>
  );
}

/** The button to Alpine for Flarum on GitHub. */
function FlarumButton({ variant }: { variant?: 'outline' }) {
  const t = useMessages();

  if (!FLARUM) {
    return null;
  }

  return (
    <ExternalButton href={FLARUM.url} variant={variant}>
      <GitHub data-icon="inline-start" aria-hidden="true" />
      {t.projects.siblingOf(FLARUM.platform)}
    </ExternalButton>
  );
}

/** Pro for Flarum has no checkout: The button starts the email that asks for it. */
function AskForPro() {
  const t = useMessages();

  if (!FLARUM?.ask) {
    return null;
  }

  return (
    <Button variant="outline" size="lg" className="max-sm:h-12" asChild>
      <a href={mailtoWithSubject(FLARUM.ask)}>
        <Mail data-icon="inline-start" aria-hidden="true" />
        {t.projects.askForPro(FLARUM.platform)}
      </a>
    </Button>
  );
}

/** Alpine for Flarum 2: the same theme on a second forum, its screens and editions. */
function Flarum() {
  const copy = useMessages().productPages.alpine.flarum;

  return (
    <HomeSection
      id="flarum"
      eyebrow={copy.eyebrow}
      title={copy.title}
      description={copy.description}
      action={<ShowcaseButton forum="flarum" platform="Flarum" />}
    >
      <Cells columns={3} from="lg">
        <Shot
          src={flarumIndex}
          alt={copy.shot}
          width={1440}
          height={900}
          crop={{ x: 450, y: 460 }}
          className="lg:col-span-2"
        />
        <Shot
          src={flarumPhone}
          alt={copy.phone}
          width={780}
          height={1688}
          className="lg:row-span-2 lg:items-center [&>div]:max-w-64"
        />
        <ul role="list" className="contents">
          {copy.tiers.map(({ name, items }, index) => (
            <li key={name} className={cn(cell, 'flex flex-col gap-6 lg:col-span-1')}>
              <h3 className={cn('text-lg font-medium tracking-[-0.02em]', index > 0 && TONE.text)}>{name}</h3>
              <ul role="list" className="flex flex-col gap-3">
                {items.map((item) => (
                  <li key={item} className="flex gap-3 text-sm/6">
                    <Check className={cn('mt-1 size-4 shrink-0', TONE.text)} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-auto">{index === 0 ? <FlarumButton variant="outline" /> : <AskForPro />}</div>
            </li>
          ))}
        </ul>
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
          <>
            <ExternalButton href={PROJECT.url} className={TONE.button}>
              {t.projects.onMyBBMods}
              <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
            </ExternalButton>
            <FlarumButton variant="outline" />
          </>
        }
        scene={
          // The picture's own shape, so the whole forum can be seen in both modes; below `md` never
          // taller than the picture, which has a fixed size there (AlpineSplit).
          <StoryScene className="max-md:max-h-[630px] max-md:w-full lg:aspect-[16/10]">
            <AlpineSplit />
          </StoryScene>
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
      <Flarum />
      <StoryCraft copy={copy.craft} stack={STACK} />
      <StoryClose next={NEXT}>
        <div className={cn(cell, 'flex flex-col gap-6')}>
          <div>
            <h3 className="text-base font-medium tracking-[-0.015em]">{copy.customize.title}</h3>
            <p className="text-muted-foreground mt-2 text-sm/6 text-pretty">
              <CodeText>{copy.customize.text}</CodeText>
            </p>
          </div>
          <pre className="border-border bg-muted/40 overflow-x-auto rounded-lg border p-4 font-mono text-xs/5">
            <code>{CUSTOM_CSS}</code>
          </pre>
        </div>
      </StoryClose>
    </>
  );
}
