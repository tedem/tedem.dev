import { Bluesky, GitHub, Instagram, X } from '@/components/shared/icons/brands';
import { cell, Cells } from '@/components/site/cells';
import ContactForm from '@/components/site/contact-form';
import { GitHubActivity } from '@/components/site/github-activity';
import Posts from '@/components/site/home/posts';
import Projects from '@/components/site/home/projects';
import { HomeSection } from '@/components/site/home/section';
import Metadata from '@/components/site/metadata';
import BrandMark from '@/components/shared/brand-mark';
import { GUTTER, PAGE_BOTTOM, PAGE_TOP } from '@/components/site/container';
import { Availability } from '@/components/site/home/hero';
import { StatusDot } from '@/components/site/status-dot';
import { Button } from '@/ui/button';
import { LEGAL_NAME, NAME } from '@/content/profile';
import { useOwnerTime } from '@/hooks/use-owner-time';
import { formatPostDate, useLocale, useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import type { CurrentWork, GitHubContributions, GitHubRepository, PostSummary } from '@/types';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  AtSign,
  BadgeCheck,
  Bookmark,
  ChartNoAxesColumn,
  Eye,
  GitFork,
  Heart,
  type LucideIcon,
  MessageCircle,
  Pin,
  Repeat2,
  Send,
  Star,
} from 'lucide-react';
import { type ComponentType, type CSSProperties, type SVGProps, useEffect, useRef, useState } from 'react';

/*
 * tedem.dev/x, /threads, /bluesky, /instagram, /github (Site\WelcomeController): the page a
 * platform's bio links to. It greets the visitor by where they came from, says what I last
 * worked on, then puts first what that platform's people come for (posts, products, or code),
 * and ends with the form, which tells me where the message came from. Every section is one
 * the site already has.
 */

type Platform = 'x' | 'threads' | 'bluesky' | 'instagram' | 'github';

/** What a platform's visitors see first after the greeting. */
type Focus = 'posts' | 'products' | 'code';

type Icon = ComponentType<SVGProps<SVGSVGElement>> | LucideIcon;

type PlatformLook = {
  focus: Focus;
  icon: Icon;
  /** The handle as the platform writes it. */
  handle: string;
  /** The profile the bio is on, for the card's "Follow" link. */
  profile: string;
  /** The platform's own color: the glow behind the card and what the visitor presses. Text wears it a shade off. */
  accent: string;
  /** The row under the post, as the platform draws it; `like` is the one that can be pressed. */
  actions: readonly (Icon | 'like')[];
  /** GitHub stars where the others like. */
  like?: 'heart' | 'star';
  /** Instagram rings its avatars. */
  ring?: boolean;
};

const PLATFORMS: Record<Platform, PlatformLook> = {
  x: {
    focus: 'posts',
    icon: X,
    handle: '@tedemedet',
    profile: 'https://x.com/tedemedet',
    accent: 'var(--foreground)',
    actions: [MessageCircle, Repeat2, 'like', ChartNoAxesColumn],
  },
  // Threads has no icon in brands.tsx; the @ stands in for its mark. Its handles are Instagram's.
  threads: {
    focus: 'posts',
    icon: AtSign,
    handle: 'tedemedet',
    profile: 'https://www.threads.net/@tedemedet',
    accent: 'var(--foreground)',
    actions: ['like', MessageCircle, Repeat2, Send],
  },
  bluesky: {
    focus: 'posts',
    icon: Bluesky,
    handle: '@tedem.dev',
    profile: 'https://bsky.app/profile/tedem.dev',
    accent: '#1185fe',
    actions: [MessageCircle, Repeat2, 'like'],
  },
  instagram: {
    focus: 'products',
    icon: Instagram,
    handle: 'tedemedet',
    profile: 'https://instagram.com/tedemedet',
    accent: '#e1306c',
    actions: ['like', MessageCircle, Send, Bookmark],
    ring: true,
  },
  github: {
    focus: 'code',
    icon: GitHub,
    handle: 'tedem',
    profile: 'https://github.com/tedem',
    accent: '#2da44e',
    actions: ['like', GitFork, Eye],
    like: 'star',
  },
};

/** True once the browser says the visitor prefers less motion; false on the server. */
function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Minutes since the page opened, ticking: The post was written "now", and stays as old as
 * the visit. Zero on the server and until the browser has mounted.
 */
function useMinutesOpen() {
  const [minutes, setMinutes] = useState(0);

  useEffect(() => {
    const opened = Date.now();
    const timer = window.setInterval(() => setMinutes(Math.floor((Date.now() - opened) / 60_000)), 15_000);

    return () => window.clearInterval(timer);
  }, []);

  return minutes;
}

/** The dots of a reply being written, as every messenger draws them. */
function Typing() {
  return (
    <span className="bg-muted inline-flex items-center gap-1 px-3 py-2" aria-hidden="true">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="bg-muted-foreground size-1.5 rounded-full motion-safe:animate-[typing-dot_1s_ease-in-out_infinite]"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

/** Eight sparks that fly out of the like when it's pressed, in the platform's color. */
function Burst() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 motion-reduce:hidden">
      {Array.from({ length: 8 }, (_, index) => (
        <span
          key={index}
          className="absolute size-1 animate-[like-burst_600ms_ease-out_forwards] rounded-full bg-(--accent-color)"
          style={{ '--angle': `${index * 45}deg` } as CSSProperties}
        />
      ))}
    </span>
  );
}

/**
 * The greeting as a pinned post, drawn the way the visitor's platform draws one: the mark as
 * the avatar with the owner's status on it, the handle they know with a way back to follow,
 * the row of actions. It's "written" first (the typing dots), then stays as old as the
 * visit. On a mouse it leans a little toward the pointer, and a light follows it. The like
 * is real in the browser only: It fills, sparks, says thanks, and is forgotten on leaving;
 * nothing is counted or sent.
 */
function PinnedPost({ look }: { look: PlatformLook }) {
  const t = useMessages();
  const copy = t.welcome.post;
  const { phase } = useOwnerTime();
  const minutes = useMinutesOpen();
  const [typed, setTyped] = useState(false);
  const [liked, setLiked] = useState(false);
  const [bursts, setBursts] = useState(0);
  const card = useRef<HTMLElement>(null);
  const LikeIcon = look.like === 'star' ? Star : Heart;

  // Written after a beat, or at once for those who prefer less motion.
  useEffect(() => {
    if (prefersReducedMotion()) {
      setTyped(true);
      return;
    }
    const timer = window.setTimeout(() => setTyped(true), 1400);

    return () => window.clearTimeout(timer);
  }, []);

  const follow = (event: React.PointerEvent<HTMLElement>) => {
    const element = card.current;
    if (!element || event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const box = element.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    element.style.setProperty('--mx', `${x * 100}%`);
    element.style.setProperty('--my', `${y * 100}%`);
    element.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 5}deg) rotateY(${(x - 0.5) * 5}deg)`;
  };

  const rest = () => {
    if (card.current) card.current.style.transform = '';
  };

  return (
    <article
      ref={card}
      onPointerMove={follow}
      onPointerLeave={rest}
      className="group/post bg-surface border-border p-gutter relative w-full max-w-md overflow-hidden rounded-2xl border shadow-[0_24px_60px_-30px_color-mix(in_oklab,var(--accent-color)_45%,transparent)] transition-transform duration-300 ease-out will-change-transform [--accent-ink:color-mix(in_oklab,var(--accent-color)_80%,black)] dark:[--accent-ink:color-mix(in_oklab,var(--accent-color)_85%,white)]"
      style={{ '--accent-color': look.accent } as CSSProperties}
    >
      {/* The light that follows the pointer. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/post:opacity-100"
        style={{
          background:
            'radial-gradient(320px circle at var(--mx, 50%) var(--my, 0%), color-mix(in oklab, var(--accent-color) 10%, transparent), transparent 70%)',
        }}
      />

      <p className="text-muted-foreground relative mb-4 flex items-center gap-1.5 text-xs font-medium">
        <Pin className="size-3 -rotate-45" aria-hidden="true" />
        {copy.pinned}
      </p>

      <header className="relative flex items-center gap-3">
        <span
          className={cn(
            'relative flex shrink-0 rounded-[calc(2.5rem*0.28+2px)] p-0.5',
            look.ring ? 'bg-[linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)]' : 'bg-transparent',
          )}
        >
          <BrandMark className="size-10 text-base" />
          {/* The owner's status on the avatar, as messengers show who is around. */}
          {phase && (
            <StatusDot phase={phase} className="ring-background absolute -right-0.5 -bottom-0.5 size-2.5 ring-2" />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-1 text-sm font-medium">
            {LEGAL_NAME}
            <BadgeCheck className="size-4 text-(--accent-color)" aria-hidden="true" />
          </span>
          <span className="text-muted-foreground truncate text-xs tabular-nums" suppressHydrationWarning>
            {look.handle} · {minutes === 0 ? copy.time : copy.minutes(minutes)}
          </span>
        </span>
        <a
          href={look.profile}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-foreground text-background focus-visible:ring-ring chip touch-hit min-h-8 shrink-0 transition-colors outline-none hover:bg-(--accent-ink) focus-visible:ring-2 focus-visible:ring-offset-2 active:bg-(--accent-ink)"
        >
          {copy.follow}
          <span className="sr-only"> {t.common.opensInNewTab}</span>
        </a>
      </header>

      {/* The text is there from the start, for assistive tech and the layout; the dots
          cover it until it's "written". */}
      <div className="relative mt-4">
        <p
          className={cn(
            'text-base/6 text-pretty transition-[opacity,filter] duration-500',
            !typed && 'opacity-0 blur-[2px] noscript:opacity-100 noscript:blur-none',
          )}
        >
          {copy.text}
        </p>
        {!typed && (
          <span className="absolute top-0 left-0 noscript:hidden">
            <Typing />
          </span>
        )}
      </div>

      <div className="text-muted-foreground relative mt-6 flex items-center justify-between">
        {look.actions.map((Action, index) =>
          Action === 'like' ? (
            <button
              key="like"
              type="button"
              aria-pressed={liked}
              onClick={() => {
                setLiked((value) => !value);
                if (!liked) setBursts((count) => count + 1);
              }}
              className="focus-visible:ring-ring touch-hit relative flex items-center gap-1.5 text-xs font-medium transition-colors outline-none hover:text-(--accent-ink) focus-visible:ring-2 active:text-(--accent-ink)"
            >
              {liked && <Burst key={bursts} />}
              <LikeIcon
                className={cn(
                  'size-5 transition-transform duration-300 ease-out',
                  liked &&
                    'scale-110 fill-(--accent-color) text-(--accent-color) motion-safe:animate-[like-pop_400ms_ease-out]',
                )}
                aria-hidden="true"
              />
              <span className="sr-only">{look.like === 'star' ? copy.star : copy.like}</span>
              {liked && (
                <span aria-hidden="true" className="text-(--accent-ink)">
                  {copy.thanks}
                </span>
              )}
            </button>
          ) : (
            <Action key={index} className="size-5" aria-hidden="true" />
          ),
        )}
      </div>
      <p role="status" className="sr-only">
        {liked && copy.thanks}
      </p>
    </article>
  );
}

/**
 * The title with the name underlined by a stroke in the platform's color, drawn as the
 * page opens (at once for those who prefer less motion).
 */
function Title({ title }: { title: string }) {
  const [before, after = ''] = title.split(NAME);

  if (before === title) return title;

  return (
    <>
      {before}
      <span className="relative inline-block whitespace-nowrap">
        {NAME}
        <svg
          aria-hidden="true"
          viewBox="0 0 200 12"
          preserveAspectRatio="none"
          className="absolute -bottom-[0.12em] left-0 h-[0.16em] w-full overflow-visible"
        >
          <path
            d="M2 9 C 50 3, 120 2, 198 6"
            pathLength={1}
            fill="none"
            stroke="var(--accent-color)"
            strokeWidth="4"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            strokeDasharray="1"
            className="motion-safe:animate-[draw-underline_900ms_ease-out_500ms_both]"
          />
        </svg>
      </span>
      {after}
    </>
  );
}

/** "2:32 PM in Istanbul", ticking; blank until the browser knows the time. */
function Clock() {
  const t = useMessages();
  const { city, timeLabel } = useOwnerTime();

  return (
    <span className="text-foreground/75 text-xs font-medium tabular-nums" suppressHydrationWarning>
      {timeLabel ? t.welcome.post.clock(city, timeLabel) : '\u00a0'}
    </span>
  );
}

/**
 * What I'm working on, as written in the admin (App\Models\CurrentWork): a cell that leads
 * to it when it has a link, with a live dot so it reads as current.
 */
function Now({ work }: { work: CurrentWork }) {
  const t = useMessages();
  const locale = useLocale();

  const body = (
    <>
      <span className="flex min-w-0 flex-col gap-2">
        <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
          <span className="relative flex size-2" aria-hidden="true">
            <span className="absolute inset-0 rounded-full bg-(--accent-color) opacity-60 motion-safe:animate-ping" />
            <span className="relative size-2 rounded-full bg-(--accent-color)" />
          </span>
          {t.welcome.now}
        </span>
        <span className="text-base font-medium tracking-[-0.02em] break-words">{work.title}</span>
        {work.description && <span className="text-muted-foreground text-sm/6 text-pretty">{work.description}</span>}
        {work.updatedAt && (
          <span className="text-muted-foreground text-xs">
            {t.welcome.updated(formatPostDate(work.updatedAt, locale))}
          </span>
        )}
      </span>
      {work.url && (
        <>
          <span className="sr-only">{t.common.opensInNewTab}</span>
          <ArrowUpRight
            className="text-subtle group-hover:text-foreground -mt-0.5 size-5 shrink-0 transition-colors"
            aria-hidden="true"
          />
        </>
      )}
    </>
  );

  const className = 'group card flex max-w-xl items-start p-gutter justify-between gap-3';

  return work.url ? (
    <a
      href={work.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(className, 'hover:bg-muted/40 active:bg-muted transition-colors')}
    >
      {body}
    </a>
  ) : (
    <div className={className}>{body}</div>
  );
}

function Activity({ calendar }: { calendar: GitHubContributions }) {
  const copy = useMessages().welcome.activity;

  return (
    <HomeSection id="activity" eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <Cells columns={1}>
        <GitHubActivity calendar={calendar} className={cell} />
      </Cells>
    </HomeSection>
  );
}

export default function WelcomePage({
  platform,
  now,
  latestPosts,
  repositories,
  contributions,
  whatsapp,
}: {
  platform: Platform;
  now: CurrentWork | null;
  latestPosts: PostSummary[];
  repositories: GitHubRepository[];
  /** Only on the GitHub page, and only when the server has a GitHub token. */
  contributions: GitHubContributions | null;
  whatsapp: boolean;
}) {
  const t = useMessages();
  const copy = t.welcome;
  const look = PLATFORMS[platform];
  const { focus, icon: Icon } = look;
  const title = copy.title(NAME);

  const posts = <Posts latest={latestPosts} />;
  const products = <Projects repositories={repositories} />;

  return (
    <>
      <Metadata title={`${copy.from[platform]} · ${title}`} description={`${copy.intro} ${copy.below[focus]}`} />

      <header
        className={cn(
          'relative isolate grid grid-cols-[minmax(0,1fr)] items-center gap-12 overflow-clip pb-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:pb-12',
          PAGE_TOP,
          GUTTER,
        )}
        style={{ '--accent-color': look.accent } as CSSProperties}
      >
        {/* The platform's color, as a glow behind the card. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-16 right-0 -z-10 size-[32rem] rounded-full opacity-30 max-lg:hidden dark:opacity-25"
          style={{ background: 'radial-gradient(closest-side, var(--accent-color), transparent)' }}
        />

        <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 flex flex-col gap-6 motion-safe:duration-700">
          <div className="flex flex-wrap items-center gap-2">
            <p className="glass chip min-h-8">
              <Icon className="size-3" aria-hidden="true" />
              {copy.from[platform]}
            </p>
            <Availability />
          </div>

          <h1 className="text-[min(2.5rem,11.5vw)]/[1.05] font-medium tracking-[-0.05em] text-balance sm:text-[3.5rem]/[1.02] lg:text-[4.5rem]/[1]">
            <Title title={title} />
          </h1>
          <p className="text-muted-foreground text-lead max-w-xl font-medium tracking-[-0.01em] text-pretty">
            {copy.intro} {copy.below[focus]}
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:gap-2">
            <Button asChild size="lg" className="max-sm:h-12">
              <a href="#message">
                {copy.write}
                <ArrowDown data-icon="inline-end" aria-hidden="true" />
              </a>
            </Button>
            <Button asChild size="lg" variant="outline" className="max-sm:h-12">
              <a href="#projects">
                {copy.products}
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </a>
            </Button>
          </div>

          {/* On a phone the card comes first; this repeats under it there. */}
          {now && (
            <div className="max-lg:hidden">
              <Now work={now} />
            </div>
          )}
        </div>

        <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:slide-in-from-bottom-6 motion-safe:fill-mode-both flex flex-col items-center gap-3 motion-safe:delay-150 motion-safe:duration-700 lg:items-end">
          <PinnedPost look={look} />
          <Clock />
        </div>

        {now && (
          <div className="lg:hidden">
            <Now work={now} />
          </div>
        )}
      </header>

      {focus === 'code' && contributions && <Activity calendar={contributions} />}
      {focus === 'products' ? (
        <>
          {products}
          {posts}
        </>
      ) : (
        <>
          {focus === 'posts' && posts}
          {products}
          {focus === 'code' && posts}
        </>
      )}

      {/* The same room above the footer as every other page. */}
      <div className={PAGE_BOTTOM}>
        <ContactForm whatsapp={whatsapp} source={platform} />
      </div>
    </>
  );
}
