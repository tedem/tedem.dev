import { Bluesky, GitHub, Instagram, X } from '@/components/shared/icons/brands';
import type { ComponentType, SVGProps } from 'react';

/*
 * Who I am, in one place. The home page sections and the /about page both read from here,
 * so a change to the bio, stack, or links shows up everywhere at once.
 */

export type Fact = {
  label: string;
  value: string;
};

export type Principle = {
  title: string;
  detail: string;
};

export type StackGroup = {
  key: 'languages' | 'frameworks' | 'platform' | 'tooling';
  items: readonly string[];
};

export type SocialLink = {
  href: string;
  label: string;
  handle: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Its brand colors, strongest first, behind its card (components/site/social-glow.tsx). */
  colors: readonly [string, string, string];
};

// Copy (bio, role, focus areas, principles, contact lines) lives in i18n/messages, per language.

/** The name next to the logo mark: site header, footer, admin sidebar. */
export const WORDMARK = 'tedem';

/** First name, as the hero greets visitors ("Hi, I'm Medet."); the author's given name in the JSON-LD. */
export const NAME = 'Medet';

/**
 * Full name: the data controller in the privacy policy, the party in the terms of service,
 * the home page's title, and the author as search engines see them (JSON-LD Person).
 */
export const LEGAL_NAME = 'Medet Erdal';

// Experience grows by itself: Enter the year you started (month is 0-based, so 0 = January).
export const CAREER_START = new Date(2012, 0, 1);

/** Group labels are translated: See `profile.stackGroups` in i18n/messages. */
export const STACK_GROUPS: readonly StackGroup[] = [
  { key: 'languages', items: ['Rust', 'Go', 'TypeScript', 'JavaScript', 'PHP', 'Swift'] },
  { key: 'frameworks', items: ['React', 'Next.js', 'Laravel', 'SwiftUI', 'Tailwind CSS'] },
  { key: 'platform', items: ['Node.js', 'PostgreSQL', 'MySQL', 'Redis'] },
  { key: 'tooling', items: ['Docker', 'Git'] },
];

/** What I'm learning and building with most right now; marked on /about. */
export const CURRENT_FOCUS: readonly string[] = ['Rust', 'Go'];

/** Every stack item as one flat list (the structured data in content/schema.ts). */
export const STACK: readonly string[] = STACK_GROUPS.flatMap((group) => group.items);

export const EMAIL = 'hello@tedem.dev';
export const MAILTO = `mailto:${EMAIL}`;

/** A mailto: link with the subject line filled in ("Project inquiry", in the page's language). */
export const mailtoWithSubject = (subject: string) => `${MAILTO}?subject=${encodeURIComponent(subject)}`;

// TODO: Set your usual working hours (24h clock, owner's timezone, end is exclusive).
export const WORKING_HOURS = { start: 9, end: 18 } as const;

/** True during working hours on a weekday, in the owner's timezone. */
export function isAtDesk(hour: number, isWeekend: boolean) {
  return !isWeekend && hour >= WORKING_HOURS.start && hour < WORKING_HOURS.end;
}

/** Hours (owner's time) when the owner is asleep: The site says so, and the clock turns dark. */
export const SLEEP_HOURS = { start: 1, end: 8 } as const;

/** What the owner is most likely doing: asleep, at the desk, off for the weekend, or away. */
export type OwnerPhase = 'asleep' | 'atDesk' | 'weekend' | 'away';

export function ownerPhase(hour: number, isWeekend: boolean): OwnerPhase {
  if (hour >= SLEEP_HOURS.start && hour < SLEEP_HOURS.end) return 'asleep';
  if (isWeekend) return 'weekend';
  return isAtDesk(hour, isWeekend) ? 'atDesk' : 'away';
}

/** The day the home page celebrates (owner's timezone); no year, so the site doesn't give an age. */
export const BIRTHDAY = { month: 1, day: 1 } as const;

/** 9 -> "09:00". */
export const formatHour = (hour: number) => `${String(hour).padStart(2, '0')}:00`;

export const SOCIALS: readonly SocialLink[] = [
  {
    href: 'https://github.com/tedem',
    label: 'GitHub',
    handle: 'tedem',
    icon: GitHub,
    colors: ['#8250df', '#2da44e', '#2da44e'],
  },
  {
    href: 'https://x.com/tedemedet',
    label: 'X',
    handle: 'tedemedet',
    icon: X,
    // Black and white, so its light is the page's own text color.
    colors: ['var(--foreground)', 'var(--muted-foreground)', 'var(--muted-foreground)'],
  },
  {
    href: 'https://instagram.com/tedemedet',
    label: 'Instagram',
    handle: 'tedemedet',
    icon: Instagram,
    colors: ['#d62976', '#fa7e1e', '#962fbf'],
  },
  {
    href: 'https://bsky.app/profile/tedem.dev',
    label: 'Bluesky',
    handle: 'tedem.dev',
    icon: Bluesky,
    colors: ['#0085ff', '#5cb6ff', '#0085ff'],
  },
];

/** Whole years between `start` and `now` (the year only counts after the anniversary). */
export function yearsSince(start: Date, now: Date) {
  let years = now.getFullYear() - start.getFullYear();
  const beforeAnniversary =
    now.getMonth() < start.getMonth() || (now.getMonth() === start.getMonth() && now.getDate() < start.getDate());
  if (beforeAnniversary) years -= 1;
  return Math.max(0, years);
}
