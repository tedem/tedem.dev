import { hasConsent, onConsentChange } from '@/lib/cookie-consent';

/*
 * Small choices the site remembers in localStorage: sounds on or off, the terminal's light
 * or dark look, which statuses were seen. Like the theme (hooks/use-appearance.tsx), they are
 * kept between visits only with the visitor's consent to preferences; without it they hold
 * for the current visit (in memory) and nothing is written. Withdrawing consent deletes them.
 * They are listed in the Privacy Policy (i18n/legal); a new key belongs there too.
 */

export const PREFERENCE_KEYS = ['sounds', 'terminal-theme', 'seen-statuses'] as const;

export type PreferenceKey = (typeof PREFERENCE_KEYS)[number];

/** This visit's values; they win over what is stored. null means "cleared". */
const memory = new Map<PreferenceKey, string | null>();

export function readPreference(key: PreferenceKey): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  // Without consent nothing stored counts, not even a value left from before it was withdrawn.
  if (typeof window === 'undefined' || !hasConsent('preferences')) return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Sets (or clears, with null) a preference; stored only with consent. */
export function writePreference(key: PreferenceKey, value: string | null) {
  memory.set(key, value);
  if (!hasConsent('preferences')) return;
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Private mode or full storage: it still holds for this visit.
  }
}

// Consent given: keep what was chosen during this visit. Withdrawn: delete it all.
onConsentChange(({ preferences }) => {
  try {
    for (const key of PREFERENCE_KEYS) {
      const value = memory.get(key);
      if (!preferences) localStorage.removeItem(key);
      else if (value !== undefined && value !== null) localStorage.setItem(key, value);
    }
  } catch {
    // No storage: nothing to keep or delete.
  }
});
