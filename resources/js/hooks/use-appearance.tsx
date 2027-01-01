import { type Look, PREFERENCE_MAX_AGE, readPreference, writePreference } from '@/lib/preference-storage';
import { useSyncExternalStore } from 'react';

export type ResolvedAppearance = Look;
export type Appearance = ResolvedAppearance | 'system';

export type UseAppearanceReturn = {
  readonly appearance: Appearance;
  readonly resolvedAppearance: ResolvedAppearance;
  readonly updateAppearance: (mode: Appearance) => void;
};

const listeners = new Set<() => void>();
let currentAppearance: Appearance = 'system';

const prefersDark = (): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

/** For the server, so that the page comes in the right theme (App\Http\Middleware\HandleAppearance). */
const setCookie = (value: string, maxAge: number): void => {
  document.cookie = `appearance=${value};path=/;max-age=${maxAge};SameSite=Lax`;
};

const readCookie = (): ResolvedAppearance | undefined =>
  document.cookie.match(/(?:^|; )appearance=(light|dark)(?:;|$)/)?.[1] as ResolvedAppearance | undefined;

/** "System" is what the site does without a choice, so choosing it deletes the one that was kept. */
const remember = (appearance: Appearance): void => {
  const value = appearance === 'system' ? null : appearance;

  writePreference(value);
  setCookie(value ?? '', value ? PREFERENCE_MAX_AGE : 0);
};

/**
 * The theme chosen earlier. The copy in localStorage decides, as it knows when it runs out, and
 * the cookie follows it: Safari deletes one set by a script after seven days, so it's set again
 * for the time that is left, and one without a copy, from an earlier version of the site, goes.
 */
const getStoredAppearance = (): Appearance => {
  const kept = readPreference();

  if (readCookie() !== kept?.value) {
    setCookie(kept?.value ?? '', kept ? Math.round((kept.until - Date.now()) / 1000) : 0);
  }

  return kept?.value ?? 'system';
};

const isDarkMode = (appearance: Appearance): boolean => {
  return appearance === 'dark' || (appearance === 'system' && prefersDark());
};

/** The canvas of each theme (app.css, `--background` of .site-root), as app.blade.php writes them too. */
const THEME_COLORS: Record<ResolvedAppearance, string> = { light: '#f5f5f7', dark: '#060606' };

const applyTheme = (appearance: Appearance): void => {
  if (typeof document === 'undefined') {
    return;
  }

  const isDark = isDarkMode(appearance);

  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  // One per system theme, or one alone: The theme chosen here goes before the system's.
  document
    .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
    .forEach((meta) => (meta.content = THEME_COLORS[isDark ? 'dark' : 'light']));
};

const subscribe = (callback: () => void) => {
  listeners.add(callback);

  return () => listeners.delete(callback);
};

const notify = (): void => listeners.forEach((listener) => listener());

const mediaQuery = (): MediaQueryList | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.matchMedia('(prefers-color-scheme: dark)');
};

const handleSystemThemeChange = (): void => {
  applyTheme(currentAppearance);
  notify();
};

export function initializeTheme(): void {
  if (typeof window === 'undefined') {
    return;
  }

  currentAppearance = getStoredAppearance();
  applyTheme(currentAppearance);

  // Set up system theme change listener
  mediaQuery()?.addEventListener('change', handleSystemThemeChange);
}

export function useAppearance(): UseAppearanceReturn {
  const appearance: Appearance = useSyncExternalStore(
    subscribe,
    () => currentAppearance,
    () => 'system',
  );

  // On its own: With "system" it changes while the choice stays the same.
  const resolvedAppearance: ResolvedAppearance = useSyncExternalStore(
    subscribe,
    () => (isDarkMode(currentAppearance) ? 'dark' : 'light'),
    () => 'light',
  );

  const updateAppearance = (mode: Appearance): void => {
    currentAppearance = mode;
    remember(mode);
    applyTheme(mode);
    notify();
  };

  return { appearance, resolvedAppearance, updateAppearance } as const;
}
