import { focusPage } from '@/lib/focus-page';
import { usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

/** Milliseconds until the new page's title and content are in place. */
const SETTLED = 100;

/**
 * Says which page has opened, as a browser does when it loads one itself. The focus stays on a
 * link that is still there, such as the menu's; if it went away with the last page, it moves to
 * the new one's content, so the next Tab goes on from there.
 */
export function PageAnnouncer() {
  // Not the query: The list of posts keeps its search there.
  const path = usePage().url.split(/[?#]/)[0];
  const shown = useRef(path);
  const [title, setTitle] = useState('');

  useEffect(() => {
    if (shown.current === path) return;

    const timer = setTimeout(() => {
      shown.current = path;
      setTitle(document.title);
      const active = document.activeElement;
      if (!active || active === document.body || active.id === 'main-content') focusPage();
    }, SETTLED);

    return () => clearTimeout(timer);
  }, [path]);

  return (
    <div role="status" className="sr-only">
      {title}
    </div>
  );
}
