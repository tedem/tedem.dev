import BrandMark from '@/components/shared/brand-mark';
import { GUTTER } from '@/components/site/container';
import { LanguageLinks } from '@/components/site/language-picker';
import { OPEN_TERMINAL_EVENT } from '@/components/site/terminal';
import { Kbd } from '@/ui/kbd';
import { Button } from '@/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/ui/toggle-group';
import { LEGAL_NAME, mailtoWithSubject, SOCIALS, WORDMARK } from '@/content/profile';
import { type Appearance, useAppearance } from '@/hooks/use-appearance';
import { useMessages, useRoutes, useSitePages } from '@/i18n';
import { useLegalTitles } from '@/i18n/legal/titles';
import { Link, usePage } from '@inertiajs/react';
import { openCookieSettings } from '@/lib/cookie-consent';
import { playSound, setSoundsEnabled, useSoundsEnabled } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import {
  ArrowRight,
  Mail,
  SquareTerminal,
  Monitor,
  Moon,
  Sun,
  Volume2,
  VolumeOff,
  type LucideIcon,
} from 'lucide-react';

/* -------------------------------------------------------------------------- */
/* Content                                                                    */
/* -------------------------------------------------------------------------- */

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

/** The look of the footer's controls: capsules of glass of one height. */
const control = `glass text-muted-foreground hover:text-foreground touch-hit flex h-9 items-center rounded-full transition-colors ${focusRing}`;

const link = `text-muted-foreground hover:text-foreground link-slide touch-hit block w-fit text-sm/6 font-medium tracking-[-0.01em] transition-colors ${focusRing}`;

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
 * a line under it and two buttons. Left out on the home and contact pages, which end
 * with the same invitation.
 */
function CallToAction() {
  const t = useMessages();
  const routes = useRoutes();

  return (
    <section
      aria-labelledby="footer-cta-title"
      className="card relative isolate overflow-hidden px-6 py-14 md:px-12 md:py-20 lg:px-16"
    >
      {/* Two soft lights in the corners, so the invitation glows a little off the canvas. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-24 -z-10 size-96 rounded-full bg-emerald-500 opacity-[0.1] blur-3xl dark:opacity-[0.14]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-40 -z-10 size-96 rounded-full bg-sky-500 opacity-[0.08] blur-3xl dark:opacity-[0.12]"
      />
      <h2
        id="footer-cta-title"
        className="max-w-2xl text-[2rem]/[1.1] font-medium tracking-[-0.04em] text-balance sm:text-[2.75rem]/[1.05]"
      >
        {t.contact.title}
      </h2>
      <p className="text-muted-foreground mt-6 max-w-[37.25rem] text-[1.0625rem]/[1.5] tracking-[-0.01em] text-pretty">
        {t.contact.description}
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:mt-12 sm:flex-row sm:gap-2">
        <Button size="lg" className="max-sm:h-12" asChild>
          <a href={mailtoWithSubject(t.contact.emailSubject)}>
            <Mail aria-hidden="true" />
            {t.contact.startEmail}
          </a>
        </Button>
        <Button size="lg" variant="outline" className="max-sm:h-12" asChild>
          <Link href={routes.contact().url}>
            {t.nav.contact}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  );
}

/**
 * Light / dark / system picker. Reuses the starter kit's useAppearance hook, so
 * the choice is stored and applied the same way as everywhere else in the app.
 * A toggle group of icon-only items: each has a name (aria-label) and a
 * tooltip (title); Radix exposes the selected one to assistive tech.
 */
function ThemeSwitch() {
  const { appearance, updateAppearance } = useAppearance();
  const t = useMessages();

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
      className="glass h-9 gap-0.5 rounded-full p-0.5"
    >
      {THEMES.map(({ value, icon: Icon }) => (
        <ToggleGroupItem
          key={value}
          value={value}
          aria-label={t.footer.theme[value]}
          title={t.footer.theme[value]}
          className="text-muted-foreground hover:text-foreground data-[state=on]:text-foreground data-[state=on]:bg-foreground/10 touch-hit h-full w-8 min-w-8 rounded-full! px-0"
        >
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

/** The terminal (components/site/terminal.tsx); ⌘K / Ctrl+K opens it too. */
function TerminalButton() {
  const t = useMessages();

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_TERMINAL_EVENT))}
      aria-label={t.terminal.open}
      title={t.terminal.open}
      className={cn(control, 'gap-2 px-3')}
    >
      <SquareTerminal className="size-4" aria-hidden="true" />
      <Kbd className="max-md:hidden">⌘K</Kbd>
    </button>
  );
}

/**
 * The visitor's settings in one row of controls of the same height: language, theme,
 * sounds and the terminal. Kept apart from the links, so the two never mix.
 */
function Preferences() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <LanguageLinks />
      <ThemeSwitch />
      <SoundSwitch />
      <TerminalButton />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Footer                                                                     */
/* -------------------------------------------------------------------------- */

export default function Footer() {
  const t = useMessages();
  const routes = useRoutes();
  const pages = useSitePages();
  const legal = useLegalTitles();
  const { url } = usePage();
  const path = url.split(/[?#]/)[0];
  const showInvitation = path !== routes.home().url && path !== routes.contact().url;

  // The brand with the visitor's settings beside it, then two short lists of links, then one
  // line with the copyright on the left and the accounts on the right. Contact details are in the
  // invitation above (or on the page itself), so they are not repeated here.
  return (
    <footer className={cn('flex flex-col gap-3 pb-6 md:gap-4 md:pb-8', GUTTER)}>
      {showInvitation && <CallToAction />}

      {/* One card: the brand and the settings, two lines of links side by side (the pages on
          the left, the site's own links on the right), then the copyright and the accounts. */}
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-8 p-6 md:p-8 lg:p-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <Brand />
            <Preferences />
          </div>

          <div className="flex flex-col gap-x-12 gap-y-6 md:flex-row md:items-center md:justify-between">
            <nav aria-label={t.footer.columns.pages}>
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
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
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                <li>
                  {/* A file, not a page: a plain link, so Inertia does not try to visit it. */}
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

        <div
          className={cn(
            'border-border text-subtle flex flex-col gap-4 border-t px-6 py-5 text-[13px]/[normal] sm:flex-row sm:items-center sm:justify-between md:px-8 lg:px-10',
          )}
        >
          {/* The year is computed in the browser, so a prerendered page never shows a stale one;
            the full name, as the site's owner and the one the rights belong to. */}
          <p className="max-sm:order-last">
            © <span suppressHydrationWarning>{new Date().getFullYear()}</span> {LEGAL_NAME}. {t.footer.rights}
          </p>

          <ul className="flex items-center gap-4 pointer-coarse:gap-7" aria-label={t.footer.columns.elsewhere}>
            {SOCIALS.map(({ href, label, icon: Icon }) => (
              <li key={label} className="flex">
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${label} ${t.common.opensInNewTab}`}
                  title={label}
                  className={`hover:text-foreground touch-hit flex transition-colors ${focusRing}`}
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
