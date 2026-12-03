import { createInertiaApp, router } from '@inertiajs/react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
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
    return <TooltipProvider delayDuration={0}>{app}</TooltipProvider>;
  },
  progress: {
    color: '#4B5563',
  },
});

// This will set light / dark mode on load...
initializeTheme();

// Inertia looks up the #fragment as the URL spells it, so a heading with Turkish letters
// (#kullan%C4%B1m) is not found and the page jumps to the top: when a page opens with it, and
// when a "#" link on the page is followed (Inertia resets the scroll on that popstate). Look it
// up decoded once Inertia has had its turn, without the smooth scroll: it jumps, as a link to
// a section should. Plain ASCII fragments are left to Inertia.
function scrollToEncodedFragment() {
  const hash = window.location.hash.slice(1);
  let id: string;
  try {
    id = decodeURIComponent(hash);
  } catch {
    return;
  }
  if (id === hash) return;
  setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'instant' }));
}

if (typeof window !== 'undefined') {
  router.on('navigate', scrollToEncodedFragment);
  window.addEventListener('hashchange', scrollToEncodedFragment);
}
