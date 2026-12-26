import { router } from '@inertiajs/react';

/*
 * Signing out makes the admin pages in the browser's history unreadable (KeepAdminPrivate), but
 * only in the tab that did it: Each tab has a key of its own. This tells the others.
 */
export function shareSignOut() {
  if (typeof BroadcastChannel === 'undefined') return;

  const channel = new BroadcastChannel('signed-out');
  channel.addEventListener('message', () => router.clearHistory());

  router.on('navigate', ({ detail }) => {
    if (detail.page.clearHistory) channel.postMessage(null);
  });
}
