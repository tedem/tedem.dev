import type { OwnerPhase } from '@/content/profile';
import { useEffect } from 'react';

/** The green square lit in the icon's top-right corner, clear of the "//." mark. */
const AT_DESK_SQUARE = '<rect x="368" y="32" width="112" height="112" fill="#10b981"/>';

/** public/favicon.svg with the square added, fetched once (it is cached) and then kept. */
let atDeskHref: Promise<string> | null = null;

function atDeskIcon(original: string) {
  atDeskHref ??= fetch(original)
    .then((response) => response.text())
    .then((svg) => `data:image/svg+xml,${encodeURIComponent(svg.replace('</svg>', `${AT_DESK_SQUARE}</svg>`))}`);

  return atDeskHref;
}

/**
 * Lights a green square on the browser tab's icon while the owner is at the desk, and puts
 * the plain icon back otherwise (and when the page goes away). The icon is the site's own
 * favicon.svg, drawn by `npm run images`, so the two never drift apart.
 */
export function useLiveFavicon(phase: OwnerPhase | null) {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]');
    if (!link || phase !== 'atDesk') return;

    const original = link.getAttribute('href') ?? '/favicon.svg';
    let active = true;

    atDeskIcon(original)
      .then((href) => {
        if (active) link.href = href;
      })
      .catch(() => {
        // Without the icon the tab simply keeps the plain one.
        atDeskHref = null;
      });

    return () => {
      active = false;
      link.href = original;
    };
  }, [phase]);
}
