import type { Locale } from '@/i18n';
import type { ConsentChoices } from '@/lib/cookie-consent';
import type { Auth } from '@/types/auth';
import type { SiteStatus } from '@/types/post';

declare module 'react' {
  interface InputHTMLAttributes<T> {
    passwordrules?: string;
  }
}

declare module '@inertiajs/core' {
  export interface InertiaConfig {
    sharedPageProps: {
      name: string;
      appUrl: string;
      auth: Auth;
      /** The visitor's cookie choices, or null while the consent banner is still due. */
      cookieConsent: ConsentChoices | null;
      /** Comments waiting for approval, on admin pages for admins; null elsewhere. */
      pendingComments: number | null;
      /** Questions waiting for an answer, in the same places. */
      pendingQuestions: number | null;
      /** The owner's statuses still up, oldest first (the header logo's story); empty in the admin. */
      statuses: SiteStatus[];
      sidebarOpen: boolean;
      /** What was typed into a form the browser sent itself, when it was refused (use-early-form.ts). */
      typed: Record<string, string> | null;
      /** Language of the current page; admin and auth pages are always "en". */
      locale: Locale;
      /** The current page in each language, or null when it has no translated twin (admin, auth). */
      alternates: Record<Locale, string> | null;
      /** The site owner's clock, from HandleInertiaRequests::share(). */
      time: {
        /** IANA timezone name, for example "Europe/Istanbul" (APP_TIMEZONE). */
        timezone: string;
        /** Current offset from UTC in minutes, east positive: 180 for UTC+3. */
        offset: number;
      };
      [key: string]: unknown;
    };
  }
}
