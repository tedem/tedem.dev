import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
          'text-muted-foreground hover:text-foreground data-[state=open]:text-foreground flex h-8 items-center gap-1.5 px-2 text-sm font-medium transition-colors',
          focusRing,
        )}
      >
        <Globe className="size-4" aria-hidden="true" />
        <span className="max-sm:hidden">{LOCALES[locale].label}</span>
        <ChevronDown className="size-3.5 transition-transform in-data-[state=open]:rotate-180" aria-hidden="true" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={12}
        className="border-border bg-background w-56 rounded-none border p-0 shadow-none ring-0"
      >
        <p className="text-muted-foreground border-border border-b px-4 py-3 text-xs font-medium">{t.language.label}</p>
        {languages.map(({ locale: code, label, href, current }) => (
          <DropdownMenuItem
            key={code}
            asChild
            className="border-border focus:bg-muted flex items-center gap-3 rounded-none border-b px-4 py-3 text-sm last:border-b-0"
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
  const languages = useLanguages();

  return (
    <nav aria-label={t.language.label} className={className}>
      <ul className="border-border divide-border flex h-8 divide-x border">
        {languages.map(({ locale, label, href, current }) => (
          <li key={locale} className="flex">
            <Link
              href={href}
              hrefLang={locale}
              lang={locale}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'flex items-center px-2.5 text-xs font-medium transition-colors',
                current ? 'bg-muted text-foreground' : 'text-subtle hover:text-foreground',
                focusRing,
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
