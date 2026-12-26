import { router } from '@inertiajs/react';

/*
 * The page change the visitor asked for and that isn't there yet. Inertia's events for a failed
 * request don't say what was asked for, or whether anyone did: Links are also loaded ahead when
 * the pointer nears them.
 */

type Visit = { id: string; url: URL; method: string };

let followed: Visit | null = null;

/** Hands it over once: Whoever tells the visitor that it failed is the last to ask. */
export function takeFollowedVisit() {
  const visit = followed;
  followed = null;
  return visit;
}

/**
 * Keeps track of it, and loads a page in full when the server's answer isn't one of the site's
 * own pages: The maintenance page of a deploy, for one, reloads by itself only then. Inertia would
 * show it in a window over the page the visitor is on. What a form sent is left alone.
 */
export function trackFollowedVisits() {
  router.on('before', ({ detail: { visit } }) => {
    if (!visit.prefetch) followed = { id: visit.id, url: visit.url, method: visit.method };
  });

  // Neither is enough alone: No page comes of a failed visit, and a page that was loaded ahead
  // ends under the name of the visit that loaded it.
  router.on('success', () => {
    followed = null;
  });
  router.on('finish', ({ detail: { visit } }) => {
    if (visit.id === followed?.id) followed = null;
  });

  router.on('httpException', ({ detail: { response } }) => {
    if (!followed || followed.method !== 'get' || 'x-inertia' in response.headers) return;
    const { href } = followed.url;
    followed = null;
    window.location.assign(href);
    return false;
  });
}
