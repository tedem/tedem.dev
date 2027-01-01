import type { Messages } from '@/i18n/messages/en';
import * as routesTr from '@/routes';
import * as routesEn from '@/routes/en';
import { show as showEn } from '@/routes/en/posts';
import { store as storeCommentEn } from '@/routes/en/posts/comments';
import { store as storeQuestionEn } from '@/routes/en/ask';
import { store as storeContactEn, whatsapp as whatsappEn } from '@/routes/en/contact';
import { store as storeQuestionTr } from '@/routes/ask';
import { store as storeReleaseEn } from '@/routes/en/workshop';
import { store as storeReleaseTr } from '@/routes/workshop';
import { store as storeContactTr, whatsapp as whatsappTr } from '@/routes/contact';
import { show as showTr } from '@/routes/posts';
import { alpine as alpineTr, settiny as settinyTr } from '@/routes/projects';
import { alpine as alpineEn, settiny as settinyEn } from '@/routes/en/projects';
import { store as storeCommentTr } from '@/routes/posts/comments';
import { usePage } from '@inertiajs/react';

/*
 * The public site comes in Turkish (default, unprefixed URLs) and English (/en/...).
 * The server decides the language from the route and shares it as the `locale` prop;
 * everything here reads that prop, so a page never has to pass the language around.
 * Admin and auth pages stay English and don't use this module.
 */

export type Locale = 'tr' | 'en';

export type { Messages };

/** The default language: no URL prefix, and the x-default of every hreflang set. */
export const DEFAULT_LOCALE: Locale = 'tr';

/** `label` in the language itself; `intl` is the BCP 47 tag for Intl and schema.org; `og` is Open Graph's form. */
export const LOCALES: Record<Locale, { label: string; intl: string; og: string }> = {
  tr: { label: 'Türkçe', intl: 'tr-TR', og: 'tr_TR' },
  en: { label: 'English', intl: 'en-US', og: 'en_US' },
};

/** Each language in a file of its own, so that a page brings only the one it's in. */
const MESSAGE_FILES: Record<Locale, () => Promise<{ default: Messages }>> = {
  tr: () => import('@/i18n/messages/tr'),
  en: () => import('@/i18n/messages/en'),
};

const loadedMessages: Partial<Record<Locale, Messages>> = {};

/** Fetches a language's copy. app.tsx waits for it before it shows a page, so useMessages() can count on it. */
export async function loadMessages(locale: Locale) {
  loadedMessages[locale] ??= (await MESSAGE_FILES[locale]()).default;
}

type SiteRoutes = {
  home: () => { url: string };
  about: () => { url: string };
  projects: () => { url: string };
  projectsSettiny: () => { url: string };
  projectsAlpine: () => { url: string };
  posts: () => { url: string };
  workshop: () => { url: string };
  ask: () => { url: string };
  contact: () => { url: string };
  terms: () => { url: string };
  privacy: () => { url: string };
  feed: () => { url: string };
  post: (args: { slug: string; publicId: string }) => { url: string };
  comment: (args: { slug: string; publicId: string }) => { url: string };
  workshopStore: () => { url: string };
  askStore: () => { url: string };
  contactStore: () => { url: string };
  contactWhatsapp: () => { url: string };
};

const ROUTES: Record<Locale, SiteRoutes> = {
  tr: {
    home: routesTr.home,
    about: routesTr.about,
    projects: routesTr.projects,
    projectsSettiny: settinyTr,
    projectsAlpine: alpineTr,
    posts: routesTr.posts,
    workshop: routesTr.workshop,
    ask: routesTr.ask,
    contact: routesTr.contact,
    terms: routesTr.terms,
    privacy: routesTr.privacy,
    feed: routesTr.feed,
    post: showTr,
    comment: storeCommentTr,
    workshopStore: storeReleaseTr,
    askStore: storeQuestionTr,
    contactStore: storeContactTr,
    contactWhatsapp: whatsappTr,
  },
  en: {
    home: routesEn.home,
    about: routesEn.about,
    projects: routesEn.projects,
    projectsSettiny: settinyEn,
    projectsAlpine: alpineEn,
    posts: routesEn.posts,
    workshop: routesEn.workshop,
    ask: routesEn.ask,
    contact: routesEn.contact,
    terms: routesEn.terms,
    privacy: routesEn.privacy,
    feed: routesEn.feed,
    post: showEn,
    comment: storeCommentEn,
    workshopStore: storeReleaseEn,
    askStore: storeQuestionEn,
    contactStore: storeContactEn,
    contactWhatsapp: whatsappEn,
  },
};

/** The language of the current page. */
export function useLocale(): Locale {
  return usePage().props.locale;
}

/** The copy of the current page's language. */
export function useMessages(): Messages {
  return loadedMessages[useLocale()]!;
}

/** Route helpers for the public pages, in the current page's language. */
export function useRoutes(): SiteRoutes {
  return ROUTES[useLocale()];
}

/** The story page of a product (pages/site/products), in the current language; null for one without. */
export function useStoryUrl(key: string): string | null {
  const routes = useRoutes();
  const stories: Record<string, () => { url: string }> = {
    settiny: routes.projectsSettiny,
    alpine: routes.projectsAlpine,
  };

  return stories[key]?.().url ?? null;
}

export type SitePage = {
  label: string;
  href: string;
  /** The address of a page of its own that belongs to this one and isn't in the menu. */
  includes?: string;
};

/**
 * The main public pages in the current language: home, about, projects, posts, contact. They are
 * the menu at every width; the workshop is a part of the projects there, the question page of
 * contact.
 */
export function useSitePages(): readonly SitePage[] {
  const t = useMessages();
  const routes = useRoutes();

  return [
    { label: t.nav.home, href: routes.home().url },
    { label: t.nav.about, href: routes.about().url },
    { label: t.nav.projects, href: routes.projects().url, includes: routes.workshop().url },
    { label: t.nav.posts, href: routes.posts().url },
    { label: t.nav.contact, href: routes.contact().url, includes: routes.ask().url },
  ];
}

/** The same pages with the workshop after the projects and the question page before the last one, for the footer. */
export function useFooterPages(): readonly SitePage[] {
  const t = useMessages();
  const routes = useRoutes();
  const pages = useSitePages();

  return [
    ...pages.slice(0, 3),
    { label: t.nav.workshop, href: routes.workshop().url },
    ...pages.slice(3, -1),
    { label: t.nav.ask, href: routes.ask().url },
    ...pages.slice(-1),
  ];
}

// UTC on both ends: "2026-11-26" is a calendar day, not an instant, and must not shift
// a day between the server render and the visitor's timezone.
const DATE_FORMATS = Object.fromEntries(
  Object.entries(LOCALES).map(([locale, { intl }]) => [
    locale,
    new Intl.DateTimeFormat(intl, {
      day: 'numeric',
      month: locale === 'en' ? 'long' : 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  ]),
) as Record<Locale, Intl.DateTimeFormat>;

/** "2026-11-26" -> "November 26, 2026" / "26 Kas 2026". */
export function formatPostDate(day: string, locale: Locale) {
  return DATE_FORMATS[locale].format(new Date(`${day}T00:00:00Z`));
}

/** "15:30" -> "3:30 PM" / "15.30". */
export function formatTime(time: string, locale: Locale) {
  if (locale === 'tr') return time.replace(':', '.');

  const [hours, minutes] = time.split(':');
  return `${Number(hours) % 12 || 12}:${minutes} ${Number(hours) < 12 ? 'AM' : 'PM'}`;
}

/** 9 -> "9:00 AM" / "09.00". */
export function formatHour(hour: number, locale: Locale) {
  return formatTime(`${String(hour).padStart(2, '0')}:00`, locale);
}
