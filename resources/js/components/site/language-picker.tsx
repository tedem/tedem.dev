import { GlidingPill } from '@/components/site/gliding-pill';
import { useGlidingPill } from '@/hooks/use-gliding-pill';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/ui/dropdown-menu';
import { type Locale, LOCALES, useLocale, useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';
import { Check, ChevronDown, Globe } from 'lucide-react';

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/**
 * Every language with the URL of this page in it (falling back to that language's home
 * page). Each is named in its own language, so a reader finds theirs whatever the page is in.
 */
function useLanguages() {
  const current = useLocale();
  const { alternates } = usePage().props;

  return (Object.keys(LOCALES) as Locale[]).map((locale) => ({
    locale,
    label: LOCALES[locale].label,
    href: alternates?.[locale] ?? (locale === 'tr' ? '/' : '/en'),
    current: locale === current,
  }));
}

/**
 * The header's language menu: a globe and the current language, opening a flat, ruled
 * panel with both languages, the current one ticked.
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
          'text-muted-foreground hover:text-foreground hover:bg-foreground/5 data-[state=open]:text-foreground data-[state=open]:bg-foreground/5 touch-hit flex h-9 items-center gap-1.5 rounded-full px-[min(0.75rem,3.25vw)] text-sm font-medium transition-colors',
          focusRing,
        )}
      >
        <Globe className="size-[min(1rem,5vw)]" aria-hidden="true" />
        <span className="max-lg:hidden">{LOCALES[locale].label}</span>
        <ChevronDown
          className="size-[min(0.875rem,4.5vw)] transition-transform in-data-[state=open]:rotate-180"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={12} className="glass w-60 rounded-3xl p-1.5 ring-0">
        <p className="text-muted-foreground px-3 pt-2 pb-1.5 text-xs font-medium">{t.language.label}</p>
        {languages.map(({ locale: code, label, href, current }) => (
          <DropdownMenuItem
            key={code}
            asChild
            className="focus:bg-foreground/[0.07] flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm"
          >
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
 * The languages as a two-part switch (the footer's): the current one is filled. Plain
 * links to the same page in the other language, so it works without JavaScript.
 */
export function LanguageLinks({ className }: { className?: string }) {
  const t = useMessages();
  const locale = useLocale();
  const languages = useLanguages();
  const pill = useGlidingPill(locale);

  return (
    <nav aria-label={t.language.label} className={className}>
      <ul className="glass isolate flex h-9 gap-0.5 rounded-full p-0.5">
        {languages.map(({ locale: code, label, href, current }) => (
          <li key={code} className="flex">
            <Link
              href={href}
              hrefLang={code}
              lang={code}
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
