import { router } from '@inertiajs/react';
import { dropDrafts } from '@/lib/post-draft';

/*
 * Signing out makes the admin pages in the browser's history unreadable (KeepAdminPrivate), but
 * only in the tab that did it: Each tab has a key of its own. This tells the others. It also drops
 * the posts' unsaved text from this device, but only when the owner signed out (LogoutResponse) or
 * deleted the account (ProfileController): A session that ran out leaves it, and a tab that still
 * has the text open keeps it again (components/admin/post-form.tsx).
 */
export function shareSignOut() {
  router.on('navigate', ({ detail }) => {
    if (detail.page.flash?.signedOut) dropDrafts();
  });

  if (typeof BroadcastChannel === 'undefined') return;

  const channel = new BroadcastChannel('signed-out');
  channel.addEventListener('message', () => router.clearHistory());

  router.on('navigate', ({ detail }) => {
    if (detail.page.clearHistory) channel.postMessage(null);
  });
}
