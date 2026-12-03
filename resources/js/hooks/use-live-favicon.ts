import type { OwnerPhase } from '@/content/profile';
import { useEffect } from 'react';

/**
 * public/favicon.svg with a green square in its top-right corner, for when the owner is
 * at the desk. Kept in step with that file by hand.
 */
const AT_DESK_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<style>.bg{fill:#171717}.fg{fill:#f5f5f5}@media (prefers-color-scheme:dark){.bg{fill:#fafafa}.fg{fill:#262626}}</style>
<rect class="bg" width="512" height="512"/>
<path class="fg" d="M97.28 428.43 L135.14 428.43 L240.47 80.9 L203.09 80.9Z M222.51 428.43 L260.37 428.43 L365.7 80.9 L328.32 80.9Z"/>
<circle class="fg" cx="383.9" cy="400.28" r="30.82"/>
<rect x="336" y="0" width="176" height="176" class="bg"/>
<rect x="368" y="32" width="112" height="112" fill="#10b981"/>
</svg>`;

const AT_DESK_HREF = `data:image/svg+xml,${encodeURIComponent(AT_DESK_ICON)}`;

/**
 * Lights a green square on the browser tab's icon while the owner is at the desk, and puts
 * the plain icon back otherwise (and when the page goes away).
 */
export function useLiveFavicon(phase: OwnerPhase | null) {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]');
    if (!link) return;

    const original = link.getAttribute('href') ?? '/favicon.svg';
    if (phase === 'atDesk') link.href = AT_DESK_HREF;

    return () => {
      link.href = original;
    };
  }, [phase]);
}
