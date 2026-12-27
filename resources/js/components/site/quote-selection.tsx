import { SteadyLabel } from '@/components/site/steady-label';
import { X as XLogo } from '@/components/shared/icons/brands';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { useMessages } from '@/i18n';
import { Check, Link2 } from 'lucide-react';
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

const MIN_LENGTH = 3;
const MAX_LENGTH = 280;

/** A part of a text fragment. A hyphen has a meaning of its own there, so it's encoded too. */
function encodePart(words: string[]) {
  return encodeURIComponent(words.join(' ')).replace(/-/g, '%2D');
}

/**
 * A link straight to the selected words, as a text fragment (`#:~:text=`). Long selections
 * are anchored by their first and last few words, so the link stays short. So are those that
 * run over several lines, paragraphs, or cells: Browsers look for one run of words within one
 * block only. `text` has its line breaks and tabs, as the selection gives them.
 */
function fragmentUrl(url: string, text: string) {
  const blocks = text
    .split(/[\n\r\t]+/)
    .map((block) => block.split(/\s+/).filter(Boolean))
    .filter((words) => words.length > 0);
  const first = blocks[0] ?? [];
  const last = blocks.at(-1) ?? [];
  const fragment =
    blocks.length > 1 || first.length > 10
      ? `${encodePart(first.slice(0, 4))},${encodePart(last.slice(-4))}`
      : encodePart(first);
  return `${url.split('#')[0]}#:~:text=${fragment}`;
}

/** The block a node lies in. A word can run through the inline elements inside it. */
function blockOf(node: Node) {
  let element = node instanceof Element ? node : node.parentElement;
  while (element?.parentElement && getComputedStyle(element).display.startsWith('inline')) {
    element = element.parentElement;
  }

  return element;
}

/**
 * The rest of a word that the selection starts or ends in the middle of, on the side it left
 * out: Browsers find whole words only.
 */
function restOfWord(node: Node, offset: number, side: 'before' | 'after') {
  const block = blockOf(node);
  if (!block || !('Segmenter' in Intl)) return '';

  // Where the selection's edge is in the text of the whole block.
  const before = document.createRange();
  before.setStart(block, 0);
  before.setEnd(node, offset);
  const edge = before.toString().length;
  const text = block.textContent;
  const word = new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text).containing(edge);
  if (!word?.isWordLike || word.index === edge) return '';

  return side === 'before' ? text.slice(word.index, edge) : text.slice(edge, word.index + word.segment.length);
}

/** The selected text, the same in whole words with its line breaks, and where it is in the window. */
type Selected = { text: string; words: string; left: number; right: number; top: number; bottom: number };

/** Space between the bar and the words, in px. */
const GAP = 8;
/** On touch screens the bar goes under the words, clear of the selection's drag handles. */
const TOUCH_GAP = 24;

/** The box around a range. Empty boxes are left out: A triple click ends at the next paragraph's start. */
function boxOf(range: Range) {
  const rects = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
  if (rects.length === 0) return null;

  return {
    left: Math.min(...rects.map((rect) => rect.left)),
    right: Math.max(...rects.map((rect) => rect.right)),
    top: Math.min(...rects.map((rect) => rect.top)),
    bottom: Math.max(...rects.map((rect) => rect.bottom)),
  };
}

/**
 * Select a sentence in a post, and a small bar rises above it: Copy a link that opens the
 * post at that very sentence, or quote it on X. It follows the selection while the page
 * scrolls and goes away when the selection does. The buttons keep the selection (they don't
 * take focus on press).
 *
 * The bar stays inside a frame: the window less a margin, the header, and the phone tab bar.
 * It moves under the words when there is no room above, and starts there on touch screens,
 * where the system shows its own menu above them.
 */
export function QuoteSelection({ container, url }: { container: RefObject<HTMLElement | null>; url: string }) {
  const t = useMessages();
  const { status, copy } = useCopyToClipboard(1600);
  const [selected, setSelected] = useState<Selected | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;

    const measure = () => {
      frame = 0;
      const selection = window.getSelection();
      const root = container.current;
      if (!selection || selection.isCollapsed || selection.rangeCount === 0 || !root) return setSelected(null);

      const range = selection.getRangeAt(0);
      const raw = selection.toString();
      const text = raw.replace(/\s+/g, ' ').trim();
      if (!root.contains(range.commonAncestorContainer) || text.length < MIN_LENGTH || text.length > MAX_LENGTH) {
        return setSelected(null);
      }

      const words =
        restOfWord(range.startContainer, range.startOffset, 'before') +
        raw +
        restOfWord(range.endContainer, range.endOffset, 'after');
      const box = boxOf(range);
      setSelected(box && { text, words, ...box });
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

  // After every render, since the bar's own width changes too ("Copied").
  useLayoutEffect(() => {
    const frame = frameRef.current?.getBoundingClientRect();
    const bar = barRef.current;
    if (!selected || !frame || !bar) return;

    const { offsetWidth: width, offsetHeight: height } = bar;
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const gap = touch ? TOUCH_GAP : GAP;
    const above = selected.top - gap - height;
    const below = selected.bottom + gap;
    const fitsAbove = above >= frame.top;
    const fitsBelow = below + height <= frame.bottom;
    const top = touch ? (fitsBelow || !fitsAbove ? below : above) : fitsAbove || !fitsBelow ? above : below;
    const left = (selected.left + selected.right - width) / 2;
    const within = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

    bar.style.left = `${within(left, frame.left, frame.right - width) - frame.left}px`;
    bar.style.top = `${within(top, frame.top, frame.bottom - height) - frame.top}px`;
    // Words scrolled out of the frame take the bar with them, rather than leave it at the edge.
    bar.style.visibility = selected.bottom <= frame.top || selected.top >= frame.bottom ? 'hidden' : 'visible';
  });

  if (!selected) return null;

  const link = fragmentUrl(url, selected.words);
  const share = `https://x.com/intent/post?text=${encodeURIComponent(`"${selected.text}"`)}&url=${encodeURIComponent(link)}`;
  const copied = status === 'copied';
  const button =
    'flex h-9 items-center gap-2 rounded-full pr-4 pl-3 text-sm font-medium whitespace-nowrap transition-colors outline-none hover:bg-foreground/8 active:bg-foreground/12 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:h-[max(2.25rem,44px)] max-[22.5rem]:gap-1.5 max-[22.5rem]:pr-3 max-[22.5rem]:text-xs max-[22.5rem]:[&_svg]:size-3';

  return (
    // The insets clear the header and the tab bar (header.tsx) by 8px.
    <div
      ref={frameRef}
      className="pointer-events-none fixed top-[4.25rem] right-[max(0.5rem,env(safe-area-inset-right))] bottom-[calc(env(safe-area-inset-bottom)+76px+0.5rem)] left-[max(0.5rem,env(safe-area-inset-left))] z-40 md:top-[4.75rem] md:bottom-[max(0.5rem,env(safe-area-inset-bottom))] print:hidden"
    >
      <div
        ref={barRef}
        role="toolbar"
        aria-label={t.posts.quote.label}
        className="glass glass-thick motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 pointer-events-auto absolute flex w-max max-w-full flex-wrap justify-center gap-1 rounded-2xl p-1 select-none"
      >
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => copy(link, t.posts.copyFailed)}
          className={button}
        >
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Link2 className="size-4" aria-hidden="true" />}
          <SteadyLabel
            labels={[t.posts.quote.copyLink, t.posts.quote.copied]}
            shown={copied ? t.posts.quote.copied : t.posts.quote.copyLink}
          />
        </button>
        <a
          href={share}
          target="_blank"
          rel="noopener noreferrer"
          onMouseDown={(event) => event.preventDefault()}
          className={button}
        >
          <XLogo className="size-4" aria-hidden="true" />
          {t.posts.quote.onX}
          <span className="sr-only"> {t.common.opensInNewTab}</span>
        </a>
      </div>
    </div>
  );
}
