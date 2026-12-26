import { CONSENT_MAX_AGE, hasConsent, onConsentChange } from '@/lib/cookie-consent';
import { useSyncExternalStore } from 'react';

export type ResolvedAppearance = 'light' | 'dark';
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

/** Kept no longer than the consent it needs. */
const setCookie = (name: string, value: string, maxAge = CONSENT_MAX_AGE): void => {
  if (typeof document === 'undefined') {
    return;
  }

  document.cookie = `${name}=${value};path=/;max-age=${maxAge};SameSite=Lax`;
};

/**
 * The theme is remembered (localStorage for the client, a cookie for SSR) only with the
 * visitor's consent to preference cookies. Without it the switch still works, for the
 * current visit only.
 */
const persist = (appearance: Appearance): void => {
  try {
    localStorage.setItem('appearance', appearance);
  } catch {
    // Storage is blocked or full: It still holds for this visit.
  }
  setCookie('appearance', appearance);
};

const forget = (): void => {
  try {
    localStorage.removeItem('appearance');
  } catch {
    // No storage: nothing to forget.
  }
  setCookie('appearance', '', 0);
};

const getStoredAppearance = (): Appearance => {
  if (typeof window === 'undefined') {
    return 'system';
  }

  try {
    return (localStorage.getItem('appearance') as Appearance) || 'system';
  } catch {
    // This runs before anything is drawn, so an error here would leave the page dead.
    return 'system';
  }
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

  // The consent runs out before what it allowed: Without it, the stored theme goes too.
  if (!hasConsent('preferences')) forget();

  currentAppearance = getStoredAppearance();
  applyTheme(currentAppearance);

  // Set up system theme change listener
  mediaQuery()?.addEventListener('change', handleSystemThemeChange);

  // Remember the current theme once preference cookies are allowed; forget it when they aren't.
  onConsentChange(({ preferences }) => (preferences ? persist(currentAppearance) : forget()));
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

    if (hasConsent('preferences')) {
      persist(mode);
    }

    applyTheme(mode);
    notify();
  };

  return { appearance, resolvedAppearance, updateAppearance } as const;
}
