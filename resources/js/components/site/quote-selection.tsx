import { X as XLogo } from '@/components/shared/icons/brands';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { useMessages } from '@/i18n';
import { Check, Link2 } from 'lucide-react';
import { type RefObject, useEffect, useState } from 'react';

const MIN_LENGTH = 3;
const MAX_LENGTH = 280;

/**
 * A link straight to the selected words, as a text fragment (`#:~:text=`). Long selections
 * are anchored by their first and last few words, so the link stays short.
 */
function fragmentUrl(url: string, text: string) {
  const words = text.split(/\s+/);
  const fragment =
    words.length > 10
      ? `${encodeURIComponent(words.slice(0, 4).join(' '))},${encodeURIComponent(words.slice(-4).join(' '))}`
      : encodeURIComponent(text);
  return `${url.split('#')[0]}#:~:text=${fragment}`;
}

type Selected = { text: string; x: number; y: number };

/**
 * Select a sentence in a post and a small bar rises above it: copy a link that opens the
 * post at that very sentence, or quote it on X. It follows the selection while the page
 * scrolls and goes away when the selection does. The buttons keep the selection (they do
 * not take focus on press).
 */
export function QuoteSelection({ container, url }: { container: RefObject<HTMLElement | null>; url: string }) {
  const t = useMessages();
  const { status, copy } = useCopyToClipboard(1600);
  const [selected, setSelected] = useState<Selected | null>(null);

  useEffect(() => {
    let frame = 0;

    const measure = () => {
      frame = 0;
      const selection = window.getSelection();
      const root = container.current;
      if (!selection || selection.isCollapsed || selection.rangeCount === 0 || !root) return setSelected(null);

      const range = selection.getRangeAt(0);
      const text = selection.toString().replace(/\s+/g, ' ').trim();
      if (!root.contains(range.commonAncestorContainer) || text.length < MIN_LENGTH || text.length > MAX_LENGTH) {
        return setSelected(null);
      }

      const box = range.getBoundingClientRect();
      setSelected({ text, x: box.left + box.width / 2, y: box.top });
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    document.addEventListener('selectionchange', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('selectionchange', schedule);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [container]);

  if (!selected) return null;

  const link = fragmentUrl(url, selected.text);
  const share = `https://x.com/intent/post?text=${encodeURIComponent(`“${selected.text}”`)}&url=${encodeURIComponent(link)}`;
  const copied = status === 'copied';
  const button =
    'flex h-8 items-center gap-1.5 px-2.5 text-xs font-medium text-background/80 transition-colors hover:text-background hover:bg-background/10';

  return (
    <div
      role="toolbar"
      aria-label={t.posts.quote.label}
      style={{ left: selected.x, top: selected.y }}
      className="bg-foreground motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 fixed z-40 flex -translate-x-1/2 -translate-y-[calc(100%+0.5rem)] items-center"
    >
      <button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => copy(link)}
        className={button}
      >
        {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Link2 className="size-3.5" aria-hidden="true" />}
        {copied ? t.posts.quote.copied : t.posts.quote.copyLink}
      </button>
      <span className="bg-background/15 h-4 w-px" aria-hidden="true" />
      <a
        href={share}
        target="_blank"
        rel="noopener noreferrer"
        onMouseDown={(event) => event.preventDefault()}
        className={button}
      >
        <XLogo className="size-3" aria-hidden="true" />
        {t.posts.quote.onX}
        <span className="sr-only"> {t.common.opensInNewTab}</span>
      </a>
      {/* The little notch pointing at the selection. */}
      <span
        aria-hidden="true"
        className="bg-foreground absolute top-full left-1/2 size-2 -translate-x-1/2 -translate-y-1 rotate-45"
      />
    </div>
  );
}
