/*
 * The theme a visitor chose (hooks/use-appearance.tsx), remembered in localStorage. Nothing is
 * written until they use the control, which says that the choice is kept. localStorage keeps a
 * value forever, so it has the time it runs out beside it.
 * It's listed in the privacy policy (i18n/legal); anything else kept in the browser belongs there too.
 */

const KEY = 'appearance';

/** Without a choice the system decides. */
export type Look = 'light' | 'dark';

/** In seconds: about six months, as the note by the control and the privacy policy say. */
export const PREFERENCE_MAX_AGE = 60 * 60 * 24 * 182;

type Preference = { value: Look; until: number };

const isPreference = (kept: unknown): kept is Preference => {
  const { value, until } = (kept ?? {}) as Partial<Preference>;

  return (value === 'light' || value === 'dark') && typeof until === 'number' && until > Date.now();
};

/** The choice and when it runs out, in milliseconds; what ran out or can't be read is deleted. */
export function readPreference(): Preference | null {
  if (typeof window === 'undefined') return null;
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (isPreference(kept)) return kept;
  } catch {
    // No storage, or a value from before it had a time to run out.
  }
  writePreference(null);
  return null;
}

/** Keeps the choice, or deletes it with null. */
export function writePreference(value: Look | null) {
  try {
    if (value === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify({ value, until: Date.now() + PREFERENCE_MAX_AGE * 1000 }));
  } catch {
    // Private mode or full storage: It still holds for this visit.
  }
}

/** Deletes what earlier versions of the site kept and this one doesn't. */
export function forgetStalePreferences() {
  document.cookie = 'cookie_consent=;path=/;max-age=0;SameSite=Lax';
  try {
    for (const key of ['sounds', 'seen-statuses', 'terminal-theme']) localStorage.removeItem(key);
  } catch {
    // No storage: nothing to delete.
  }
}
