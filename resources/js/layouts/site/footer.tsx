import { GitHub } from '@/components/shared/icons/brands';
import BrandMark from '@/components/shared/brand-mark';
import { GUTTER } from '@/components/site/container';
import { GlidingPill } from '@/components/site/gliding-pill';
import { LanguageLinks } from '@/components/site/language-picker';
import { OPEN_TERMINAL_EVENT } from '@/components/site/terminal-opener';
import { Kbd } from '@/ui/kbd';
import { Button } from '@/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/ui/toggle-group';
import { LEGAL_NAME, mailtoWithSubject, SOCIALS, WORDMARK } from '@/content/profile';
import { LARAVEL_PARTS, REPOSITORY, sourceUrl, STACK } from '@/content/source';
import { type Appearance, useAppearance } from '@/hooks/use-appearance';
import { useGlidingPill } from '@/hooks/use-gliding-pill';
import { useMessages, useNavigationPages, useRoutes } from '@/i18n';
import { useLegalTitles } from '@/i18n/legal/titles';
import { Link, usePage } from '@inertiajs/react';
import { openCookieSettings } from '@/lib/cookie-consent';
import { setMotionStopped, useMotionStopped } from '@/lib/motion';
import { useIsApple } from '@/hooks/use-is-apple';
import { playSound, setSoundsEnabled, useSoundsEnabled } from '@/lib/sounds';
import { sectionTitle } from '@/components/site/section-header';
import { cn } from '@/lib/utils';
import {
  ArrowRight,
  ArrowUpRight,
  Mail,
  SquareTerminal,
  Monitor,
  Moon,
  Pause,
  Play,
  Sun,
  Volume2,
  VolumeOff,
  type LucideIcon,
} from 'lucide-react';
import { Fragment, useState } from 'react';

/* -------------------------------------------------------------------------- */
/* Content                                                                    */
/* -------------------------------------------------------------------------- */

type LaravelPart = (typeof LARAVEL_PARTS)[number];

type ThemeOption = {
  value: Appearance;
  icon: LucideIcon;
};

const THEMES: readonly ThemeOption[] = [
  { value: 'light', icon: Sun },
  { value: 'dark', icon: Moon },
  { value: 'system', icon: Monitor },
];

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** The two lists of links: on a phone in two columns, for a finger with rows 44px apart or more. */
const links = 'flex flex-wrap gap-x-6 gap-y-2 max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-2 pointer-coarse:gap-y-6';

/** The look of the footer's controls: capsules of glass of one height. */
const control = `glass text-muted-foreground hover:text-foreground active:text-foreground active:bg-foreground/10 touch-hit flex h-9 items-center rounded-full transition-colors ${focusRing}`;

const link = `text-muted-foreground hover:text-foreground active:text-foreground link-slide touch-hit block w-fit text-sm/6 font-medium tracking-[-0.01em] ${focusRing}`;

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

/** The brand column: the logo and name at the header's size and one line about the site. */
function Brand() {
  const t = useMessages();
  const routes = useRoutes();

  return (
    <div className="flex flex-col items-start gap-4">
      <Link href={routes.home().url} className={`touch-hit flex items-center gap-3 ${focusRing}`}>
        <BrandMark className="size-8 text-sm" />
        <span className="text-base font-semibold tracking-[-0.02em]">{WORDMARK}</span>
      </Link>
      <p className="text-muted-foreground max-w-xs text-sm/6 text-pretty">{t.footer.sayHelloText}</p>
    </div>
  );
}

/**
 * The band above the links, like "Ready to ship?" on laravel.com/cloud: the question,
 * a line under it, and two buttons. Left out on the home and contact pages, which end
 * with the same invitation, and on the question page, which has its own.
 */
function CallToAction() {
  const t = useMessages();
  const routes = useRoutes();

  return (
    <section aria-labelledby="footer-cta-title" className="card p-gutter relative isolate overflow-hidden md:p-16">
      {/* Two soft lights in the corners, so the invitation glows a little off the canvas. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-24 -z-10 size-96 rounded-full bg-emerald-500 opacity-[0.1] blur-3xl dark:opacity-[0.14]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-40 -z-10 size-96 rounded-full bg-sky-500 opacity-[0.08] blur-3xl dark:opacity-[0.12]"
      />
      <h2 id="footer-cta-title" className={cn('max-w-2xl', sectionTitle)}>
        {t.contact.title}
      </h2>
      <p className="text-muted-foreground text-lead mt-4 max-w-[37.25rem] tracking-[-0.01em] text-pretty">
        {t.contact.description}
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:gap-2">
        <Button size="lg" className="max-sm:h-12" asChild>
          <a href={mailtoWithSubject(t.contact.emailSubject)}>
            <Mail data-icon="inline-start" aria-hidden="true" />
            {t.contact.startEmail}
          </a>
        </Button>
        <Button size="lg" variant="outline" className="max-sm:h-12" asChild>
          <Link href={routes.contact().url}>
            {t.nav.contact}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  );
}

/**
 * Light / dark / system picker. Reuses the starter kit's useAppearance hook, so
 * the choice is stored and applied the same way as everywhere else in the app.
 * A toggle group of icon-only items: Each has a name (aria-label) and a
 * tooltip (title); Radix exposes the selected one to assistive tech.
 */
function ThemeSwitch() {
  const { appearance, updateAppearance } = useAppearance();
  const t = useMessages();
  const pill = useGlidingPill(appearance);

  return (
    <ToggleGroup
      type="single"
      size="sm"
      value={appearance}
      onValueChange={(value) => {
        if (!value) return;
        updateAppearance(value as Appearance);
        playSound('click');
      }}
      aria-label={t.footer.theme.label}
      className="glass isolate h-9 gap-0.5 rounded-full p-0.5"
    >
      {THEMES.map(({ value, icon: Icon }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          aria-label={t.footer.theme[value]}
          title={t.footer.theme[value]}
          // No layer of its own when focused, so the pill inside it still passes under the other icons.
          // Under a finger each area ends where the next begins; 44px would put the row on two lines.
          className="group/glide text-muted-foreground hover:text-foreground data-[state=on]:text-foreground active:bg-foreground/5 touch-hit relative h-full w-8 min-w-8 rounded-full! px-0 focus:z-auto focus-visible:z-auto data-[state=on]:bg-transparent pointer-coarse:w-9 pointer-coarse:after:w-[calc(100%+0.125rem)]!"
        >
          {value === appearance && <GlidingPill ref={pill} />}
          <Icon aria-hidden="true" />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

/** Turns the site's small control sounds (lib/sounds.ts) on and off; off by default. */
function SoundSwitch() {
  const t = useMessages();
  const enabled = useSoundsEnabled();
  const label = enabled ? t.footer.sounds.off : t.footer.sounds.on;

  return (
    <button
      type="button"
      onClick={() => setSoundsEnabled(!enabled)}
      aria-pressed={enabled}
      aria-label={t.footer.sounds.label}
      title={label}
      className={cn(control, 'w-9 justify-center', enabled && 'text-foreground bg-foreground/10')}
    >
      {enabled ? (
        <Volume2 className="size-4" aria-hidden="true" />
      ) : (
        <VolumeOff className="size-4" aria-hidden="true" />
      )}
    </button>
  );
}

/** Stops what moves by itself on every page (lib/motion.ts); with reduced motion nothing does. */
function MotionSwitch() {
  const t = useMessages();
  const stopped = useMotionStopped();
  const Icon = stopped ? Play : Pause;

  return (
    <button
      type="button"
      onClick={() => {
        setMotionStopped(!stopped);
        playSound('click');
      }}
      aria-pressed={!stopped}
      aria-label={t.footer.motion.label}
      title={stopped ? t.footer.motion.on : t.footer.motion.off}
      className={cn(control, 'w-9 justify-center motion-reduce:hidden')}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}

/** The terminal (components/site/terminal.tsx); ⌘K, or Ctrl+K where there's no ⌘ key, opens it too. */
function TerminalButton() {
  const t = useMessages();
  // The server can't tell, so its page says ⌘K until the scripts run.
  const apple = useIsApple();

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_TERMINAL_EVENT))}
      aria-label={t.terminal.open}
      title={t.terminal.open}
      className={cn(control, 'gap-2 px-3')}
    >
      <SquareTerminal className="size-4" aria-hidden="true" />
      <Kbd className="max-md:hidden">{apple ? '⌘K' : 'Ctrl+K'}</Kbd>
    </button>
  );
}

/**
 * The visitor's settings in one row of controls of the same height: language, theme,
 * sounds, motion, and the terminal. Kept apart from the links, so the two never mix.
 */
function Preferences() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <LanguageLinks />
      <ThemeSwitch />
      <SoundSwitch />
      <MotionSwitch />
      <TerminalButton />
    </div>
  );
}

/**
 * How the site is made, small: that its code is open, what it's built with, and the parts of
 * Laravel it uses. Picking a part, by tap, click, or keyboard, says what it does here on the line
 * under them, with a link to the file that shows it; pointing at one gives a first look.
 */
function Source() {
  const t = useMessages();
  const copy = t.footer.source;
  const [picked, setPicked] = useState<LaravelPart | null>(null);
  const [pointed, setPointed] = useState<LaravelPart | null>(null);
  const part = pointed ?? picked;

  return (
    <div className="border-border px-gutter relative isolate grid gap-x-12 gap-y-6 overflow-hidden border-t py-6 text-xs/5 md:px-8 lg:grid-cols-[auto_minmax(0,1fr)]">
      {/* Laravel's red, faint, from the corner its parts are in. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(50%_120%_at_100%_100%,color-mix(in_oklab,#ff2d20_9%,transparent),transparent)]"
      />

      {/* On a phone the title and the link have a line each beside the icon, and what the site is
          built with the whole width under them, so none of the three breaks in the middle. */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)] content-start gap-x-3 max-sm:gap-y-3">
        <span
          aria-hidden="true"
          className="glass text-foreground flex size-10 shrink-0 items-center justify-center rounded-full sm:row-span-2"
        >
          <GitHub className="size-5" />
        </span>
        <p className="text-muted-foreground">
          <span className="text-foreground font-medium max-sm:block">{copy.title}</span>{' '}
          <a
            href={REPOSITORY}
            target="_blank"
            rel="noopener noreferrer"
            className={cn('link-slide touch-hit hover:text-foreground active:text-foreground font-medium', focusRing)}
          >
            {copy.link}
            <span className="sr-only"> {t.common.opensInNewTab}</span>
            <ArrowUpRight className="ml-1 inline size-3 align-[-0.1em]" aria-hidden="true" />
          </a>
        </p>
        <p className="text-muted-foreground max-sm:col-span-full">
          {STACK.map((name, index) => (
            <Fragment key={name}>
              {index > 0 && ' '}
              <span className="whitespace-nowrap">
                {name}
                {index < STACK.length - 1 && ' ·'}
              </span>
            </Fragment>
          ))}
        </p>
      </div>

      <div className="lg:text-right">
        {/* Two columns on a phone, in line with the links above, where a phone is wide enough for
            them. Four and four from lg, so no name is left alone on the last row. On a touch screen the
            rows stand 44px apart, so the areas under a finger don't overlap. */}
        <ul
          role="list"
          className="flex flex-wrap gap-2 max-sm:grid max-sm:grid-cols-[repeat(auto-fit,minmax(min(100%,7.875rem),1fr))] lg:ml-auto lg:max-w-[32rem] lg:justify-end"
          aria-label={copy.parts}
        >
          {LARAVEL_PARTS.map((item) => (
            <li key={item.key}>
              <button
                type="button"
                aria-pressed={picked?.key === item.key}
                onClick={() => setPicked(picked?.key === item.key ? null : item)}
                onPointerEnter={(event) => event.pointerType === 'mouse' && setPointed(item)}
                onPointerLeave={() => setPointed(null)}
                className={cn(
                  'border-border text-muted-foreground touch-hit chip min-h-8 border font-mono transition-colors hover:border-[#ff2d20]/40 hover:text-[#d3170b] active:border-[#ff2d20]/40 active:text-[#d3170b] aria-pressed:border-[#d3170b] aria-pressed:text-[#d3170b] max-sm:w-full max-sm:justify-center max-sm:px-2 dark:hover:text-[#ff8078] dark:active:text-[#ff8078] dark:aria-pressed:border-[#ff8078] dark:aria-pressed:text-[#ff8078] pointer-coarse:min-h-9',
                  focusRing,
                )}
              >
                {item.name}
              </button>
            </li>
          ))}
        </ul>
        {/* Two lines are kept where the line is short, so nothing moves when a longer text is picked. */}
        <p className="text-muted-foreground mt-3 max-md:min-h-10 lg:max-xl:min-h-10">
          <span aria-live="polite">
            {part ? (
              <>
                <span className="text-foreground font-mono">{part.name}</span> {copy.about[part.key]}
              </>
            ) : (
              copy.hint
            )}
          </span>
          {part && part === picked && (
            <>
              {' '}
              <a
                href={sourceUrl(part.file)}
                target="_blank"
                rel="noopener noreferrer"
                className={cn('link-slide touch-hit text-foreground font-medium whitespace-nowrap', focusRing)}
              >
                {copy.code}
                <span className="sr-only">
                  : {part.name} {t.common.opensInNewTab}
                </span>
                <ArrowUpRight className="ml-1 inline size-3 align-[-0.1em]" aria-hidden="true" />
              </a>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Footer                                                                     */
/* -------------------------------------------------------------------------- */

export default function Footer() {
  const t = useMessages();
  const routes = useRoutes();
  const pages = useNavigationPages();
  const legal = useLegalTitles();
  const { url, component } = usePage();
  const path = url.split(/[?#]/)[0];
  // Not on the pages that end with an invitation or a form of their own.
  const showInvitation =
    path !== routes.home().url && path !== routes.contact().url && !['site/welcome', 'site/ask'].includes(component);

  // The brand with the visitor's settings beside it, then two short lists of links, then one
  // line with the copyright on the left and the accounts on the right. Contact details are in the
  // invitation above (or on the page itself), so they aren't repeated here.
  return (
    <footer className={cn('flex flex-col gap-3 pb-6 md:gap-4 md:pb-8', GUTTER)}>
      {showInvitation && <CallToAction />}

      {/* One card: the brand and the settings, two lines of links side by side (the pages on
          the left, the site's own links on the right), how the site is made, then the copyright and
          the accounts. */}
      <div className="card overflow-hidden">
        <div className="p-gutter flex flex-col gap-8 md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <Brand />
            <Preferences />
          </div>

          <div className="flex flex-col gap-x-12 gap-y-6 md:flex-row md:items-center md:justify-between pointer-coarse:gap-y-8">
            <nav aria-label={t.footer.columns.pages}>
              <ul className={links}>
                {pages.map(({ label, href }) => (
                  <li key={href}>
                    <Link href={href} prefetch className={cn(link, 'text-foreground')}>
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label={t.footer.columns.site}>
              <ul className={links}>
                <li>
                  {/* A file, not a page: a plain link, so Inertia doesn't try to visit it. */}
                  <a href={routes.feed().url} type="application/atom+xml" className={link}>
                    {t.footer.feed}
                  </a>
                </li>
                <li>
                  <Link href={routes.privacy().url} className={link}>
                    {legal.privacy}
                  </Link>
                </li>
                <li>
                  <Link href={routes.terms().url} className={link}>
                    {legal.terms}
                  </Link>
                </li>
                <li>
                  <button type="button" onClick={openCookieSettings} className={link}>
                    {t.footer.cookieSettings}
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <Source />

        <div
          className={cn(
            'border-border text-muted-foreground px-gutter flex flex-col gap-4 border-t py-6 text-xs/5 sm:flex-row sm:items-center sm:justify-between md:px-8',
          )}
        >
          {/* The server's year, which the page keeps where the browser's differs, around New Year;
            the full name, as the site's owner and the one the rights belong to. */}
          <p className="max-sm:order-last">
            © <span suppressHydrationWarning>{new Date().getFullYear()}</span> {LEGAL_NAME}. {t.footer.rights}
          </p>

          <ul
            role="list"
            className="flex items-center gap-4 pointer-coarse:gap-8"
            aria-label={t.footer.columns.elsewhere}
          >
            {SOCIALS.map(({ href, label, icon: Icon }) => (
              <li key={label} className="flex">
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${label} ${t.common.opensInNewTab}`}
                  title={label}
                  className={`hover:text-foreground active:text-foreground touch-hit flex transition-colors ${focusRing}`}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
