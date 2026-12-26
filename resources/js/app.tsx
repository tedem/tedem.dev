// Before Inertia, so it hears of Back and Forward first.
import '@/lib/back-guard';
import { createInertiaApp, router } from '@inertiajs/react';
import { TooltipProvider } from '@/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import { forgetWithoutConsent } from '@/lib/preference-storage';
import { shareSignOut } from '@/lib/shared-sign-out';
import ErrorBoundary from '@/components/shared/error-boundary';
import SiteLayout from '@/layouts/site/layout';
import type { ComponentType } from 'react';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

const pages = import.meta.glob<{ default: ComponentType }>('./pages/**/*.tsx');

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- layouts take their own props
type Layout = ComponentType<any>;

const layoutModules = {
  admin: () => import('@/layouts/admin/layout'),
  settings: () => import('@/layouts/admin/settings-layout'),
  auth: () => import('@/layouts/auth/layout'),
} satisfies Record<string, () => Promise<{ default: Layout }>>;

type LayoutKey = keyof typeof layoutModules;

/** Filled by resolve() before a page renders, so the layout callback can stay synchronous. */
const loadedLayouts: Partial<Record<LayoutKey, Layout>> = {};

function layoutsFor(name: string): LayoutKey[] {
  if (name.startsWith('auth/')) return ['auth'];
  if (name.startsWith('admin/settings/')) return ['admin', 'settings'];
  if (name.startsWith('admin/')) return ['admin'];

  return [];
}

/** In place of everything, when the layout itself breaks. No props can be counted on here. */
function Broken() {
  const turkish = document.documentElement.lang === 'tr';

  return (
    <main className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-xl font-semibold">{turkish ? 'Bir şeyler ters gitti' : 'Something went wrong'}</h1>
      <p className="mt-4">
        {/* Not a link: With a #fragment in the address, it would load nothing. */}
        <button type="button" onClick={() => window.location.reload()} className="underline underline-offset-4">
          {turkish ? 'Sayfayı yenile' : 'Reload the page'}
        </button>
      </p>
    </main>
  );
}

void createInertiaApp({
  title: (title) => (title ? `${title} - ${appName}` : appName),
  // Pages are grouped by area (pages/site, pages/admin, pages/auth); the folder picks the layout.
  // Admin and auth layouts load with their pages, so visitors to the site never download them.
  resolve: async (name) => {
    const [page] = await Promise.all([
      pages[`./pages/${name}.tsx`]?.(),
      ...layoutsFor(name).map(async (key) => {
        loadedLayouts[key] ??= (await layoutModules[key]()).default;
      }),
    ]);

    if (!page) throw new Error(`Page not found: ${name}`);

    return page.default;
  },
  layout: (name) => {
    const layouts = layoutsFor(name).map((key) => loadedLayouts[key]!);

    return layouts.length === 0 ? SiteLayout : layouts.length === 1 ? layouts[0] : layouts;
  },
  strictMode: true,
  withApp(app) {
    return (
      <ErrorBoundary fallback={<Broken />}>
        <TooltipProvider delayDuration={0}>{app}</TooltipProvider>
      </ErrorBoundary>
    );
  },
  progress: {
    color: '#4B5563',
  },
});

// This will set light / dark mode on load...
initializeTheme();

// Inertia looks up the #fragment as the URL spells it, so a heading with Turkish letters
// (#kullan%C4%B1m) isn't found, and the page jumps to the top: when a page opens with it, and
// when a "#" link on the page is followed (Inertia resets the scroll on that popstate). Look it
// up decoded once Inertia has had its turn; the page's smooth scrolling carries it there.
// Plain ASCII fragments are left to Inertia.
function scrollToEncodedFragment() {
  const hash = window.location.hash.slice(1);
  let id: string;
  try {
    id = decodeURIComponent(hash);
  } catch {
    return;
  }
  if (id === hash) return;
  setTimeout(() => document.getElementById(id)?.scrollIntoView());
}

if (typeof window !== 'undefined') {
  forgetWithoutConsent();
  shareSignOut();
  router.on('navigate', scrollToEncodedFragment);
  window.addEventListener('hashchange', scrollToEncodedFragment);
}
