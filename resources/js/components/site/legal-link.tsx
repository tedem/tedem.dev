import { useMessages, useRoutes } from '@/i18n';
import { useLegalNames } from '@/i18n/legal/titles';

/** A legal page named under a form. It opens in a new tab, so what was typed stays. */
export function LegalLink({ page, className }: { page: 'privacy' | 'terms'; className?: string }) {
  const t = useMessages();
  const routes = useRoutes();
  const name = useLegalNames()[page];

  return (
    // The note is in the label, not in the link: In Turkish, an ending follows the name directly.
    <a
      href={routes[page]().url}
      target="_blank"
      rel="noopener"
      aria-label={`${name} ${t.common.opensInNewTab}`}
      className={className}
    >
      {name}
    </a>
  );
}
