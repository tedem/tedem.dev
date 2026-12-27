import { GlidingPill } from '@/components/site/gliding-pill';
import { useGlidingPill } from '@/hooks/use-gliding-pill';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { type Locale, LOCALES, useLocale, useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import { Link, router, usePage } from '@inertiajs/react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef } from 'react';

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/**
 * Every language with the URL of this page in it (falling back to that language's home
 * page). Each is named in its own language, so a reader finds theirs whatever the page is in.
 */
function useLanguages() {
  const current = useLocale();
  const { component, props } = usePage();
  const { alternates } = props;

  return (Object.keys(LOCALES) as Locale[]).map((locale) => ({
    locale,
    label: LOCALES[locale].label,
    href: alternates?.[locale] ?? (locale === 'tr' ? '/' : '/en'),
    // A post is in one language only and leads to the other language's list, which opens at its top.
    translated: component !== 'site/post' && Boolean(alternates?.[locale]),
    current: locale === current,
  }));
}

/**
 * The header's language menu: a globe and the current language, opening a glass
 * panel with both languages, the current one checked. The room in the button is a part of the
 * gutter, 12px at its sides and 8px between, so it gives way with enlarged text.
 */
export function LanguageMenu() {
  const t = useMessages();
  const locale = useLocale();
  const languages = useLanguages();

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={`${t.language.label}: ${LOCALES[locale].label}`}
        className={cn(
          'text-muted-foreground hover:text-foreground hover:bg-foreground/5 active:bg-foreground/10 data-[state=open]:text-foreground data-[state=open]:bg-foreground/5 touch-hit flex h-9 items-center gap-[calc(var(--spacing-gutter)/3)] rounded-full px-[calc(var(--spacing-gutter)/2)] text-sm font-medium transition-colors select-none',
          focusRing,
        )}
      >
        <Globe className="size-[min(var(--bar-rem),5vw)]" aria-hidden="true" />
        <span className="max-lg:hidden">{LOCALES[locale].label}</span>
        <ChevronDown
          className="size-[min(var(--bar-rem),5vw)] in-data-[state=open]:rotate-180 motion-safe:transition-transform"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={12} className="glass grid w-60 gap-1 ring-0">
        <p className="text-muted-foreground px-3 py-2 text-xs font-medium">{t.language.label}</p>
        {languages.map(({ locale: code, label, href, current }) => (
          <DropdownMenuItem key={code} asChild className="focus:bg-foreground/[0.07] min-h-10 pointer-coarse:min-h-11">
            <Link href={href} hrefLang={code} lang={code} aria-current={current ? 'page' : undefined}>
              <span className={cn('flex-1 font-medium', !current && 'text-muted-foreground')}>{label}</span>
              {current ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <span className="text-muted-foreground text-xs font-medium" aria-hidden="true">
                  {code}
                </span>
              )}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * The languages as a two-part switch (the footer's): The current one is filled. Plain
 * links to the same page in the other language, so it works without JavaScript. A page that
 * exists in both keeps the switch where it was on the screen, so the change is seen from there.
 */
export function LanguageLinks({ className }: { className?: string }) {
  const t = useMessages();
  const locale = useLocale();
  const languages = useLanguages();
  const pill = useGlidingPill(locale);
  const nav = useRef<HTMLElement>(null);
  const switching = useRef(false);
  const heldAt = useRef<number | null>(null);

  // Where the switch is on the screen, at the last moment before the other language is drawn.
  useEffect(
    () =>
      router.on('beforeUpdate', () => {
        heldAt.current = switching.current ? (nav.current?.getBoundingClientRect().top ?? null) : null;
        switching.current = false;
      }),
    [],
  );

  // The two languages rarely fill the same height; take up the difference before it's painted.
  useLayoutEffect(() => {
    const from = heldAt.current;
    heldAt.current = null;
    if (!nav.current || from === null) return;

    // The browser would do it too, a moment later; twice is once too often.
    const root = document.documentElement;
    root.style.overflowAnchor = 'none';
    window.scrollBy({ top: nav.current.getBoundingClientRect().top - from, behavior: 'instant' });
    const frame = requestAnimationFrame(() => root.style.removeProperty('overflow-anchor'));

    return () => cancelAnimationFrame(frame);
  }, [locale]);

  return (
    <nav ref={nav} aria-label={t.language.label} className={className}>
      <ul className="glass isolate flex h-9 gap-0.5 rounded-full p-0.5">
        {languages.map(({ locale: code, label, href, current, translated }) => (
          <li key={code} className="flex">
            <Link
              href={href}
              hrefLang={code}
              lang={code}
              preserveScroll={translated}
              onStart={() => {
                switching.current = translated && !current;
              }}
              onCancel={() => {
                switching.current = false;
              }}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'group/glide touch-hit relative flex items-center rounded-full px-3 text-xs font-medium transition-colors',
                current ? 'text-foreground' : 'text-muted-foreground hover:text-foreground active:bg-foreground/5',
                focusRing,
              )}
            >
              {current && <GlidingPill ref={pill} />}
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
