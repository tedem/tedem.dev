import { router } from '@inertiajs/react';
import { useEffect } from 'react';

/** The post editor's text is the writer's, and it says itself when the post has changed since. */
const KEEPS = /^admin\/(settings\/|posts\/(create|edit)$)/;

/**
 * Keeps the admin's pages from showing what was there before a change: The ones loaded ahead are
 * dropped with every change, and one that Back or Forward brings up is loaded again.
 */
export function useFreshPages() {
  useEffect(() => {
    let reloading = false;

    const removeFinish = router.on('finish', ({ detail: { visit } }) => {
      if (visit.method !== 'get') router.flushAll();
    });

    const removeNavigate = router.on('navigate', ({ detail: { page, type } }) => {
      if (type !== 'history' || !page.component.startsWith('admin/') || KEEPS.test(page.component)) return;

      reloading = true;
      router.reload({ onFinish: () => (reloading = false) });
    });

    // Right after a release, Inertia drops the answer to a reload: Load the page from scratch.
    const removeLocation = router.on('location', ({ detail }) => {
      if (reloading && detail.versionChange) window.location.reload();
    });

    return () => {
      removeFinish();
      removeNavigate();
      removeLocation();
    };
  }, []);
}
