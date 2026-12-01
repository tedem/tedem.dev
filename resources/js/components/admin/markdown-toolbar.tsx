import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  codeBlock,
  continueList,
  divider,
  type Edit,
  link,
  type Selection,
  table,
  toggleLines,
  wrap,
} from '@/lib/markdown-edit';
import { cn } from '@/lib/utils';
import {
  Bold,
  Code,
  Heading2,
  Heading3,
  Image,
  Italic,
  Link,
  List,
  ListOrdered,
  ListTodo,
  Minus,
  SquareTerminal,
  Strikethrough,
  Table,
  TextQuote,
  type LucideIcon,
} from 'lucide-react';
import { type KeyboardEvent, type RefObject, useEffect, useRef, useState } from 'react';

/*
 * Formatting buttons for the Markdown body: they write the Markdown for you, around the
 * selection or at the caret. The same actions have keyboard shortcuts in the textarea, and
 * Enter carries a list on. Every change is one native insertion, so undo works as usual.
 */

type Action = {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Shown in the tooltip: "Mod" is ⌘ on Apple devices and Ctrl elsewhere. */
  keys?: string[];
  run: (selection: Selection) => Edit;
};

const GROUPS: Action[][] = [
  [
    { id: 'h2', label: 'Heading', icon: Heading2, run: (s) => toggleLines(s, 'h2') },
    { id: 'h3', label: 'Subheading', icon: Heading3, run: (s) => toggleLines(s, 'h3') },
  ],
  [
    { id: 'bold', label: 'Bold', icon: Bold, keys: ['Mod', 'B'], run: (s) => wrap(s, '**', '**', 'bold text') },
    { id: 'italic', label: 'Italic', icon: Italic, keys: ['Mod', 'I'], run: (s) => wrap(s, '_', '_', 'italic text') },
    {
      id: 'strike',
      label: 'Strikethrough',
      icon: Strikethrough,
      keys: ['Mod', 'Shift', 'X'],
      run: (s) => wrap(s, '~~', '~~', 'struck text'),
    },
  ],
  [
    { id: 'link', label: 'Link', icon: Link, keys: ['Mod', 'K'], run: link },
    {
      id: 'image',
      label: 'Image',
      icon: Image,
      run: (s) => {
        // ![alt](url): the alt text is selected first, like a link's label.
        const edit = link(s);
        return { ...edit, insert: '!' + edit.insert, select: [edit.select[0] + 1, edit.select[1] + 1] };
      },
    },
    { id: 'code', label: 'Inline code', icon: Code, keys: ['Mod', 'E'], run: (s) => wrap(s, '`', '`', 'code') },
    { id: 'codeblock', label: 'Code block', icon: SquareTerminal, keys: ['Mod', 'Shift', 'E'], run: codeBlock },
  ],
  [
    {
      id: 'bullet',
      label: 'Bulleted list',
      icon: List,
      keys: ['Mod', 'Shift', '8'],
      run: (s) => toggleLines(s, 'bullet'),
    },
    {
      id: 'number',
      label: 'Numbered list',
      icon: ListOrdered,
      keys: ['Mod', 'Shift', '7'],
      run: (s) => toggleLines(s, 'number'),
    },
    { id: 'task', label: 'Task list', icon: ListTodo, run: (s) => toggleLines(s, 'task') },
    { id: 'quote', label: 'Quote', icon: TextQuote, keys: ['Mod', 'Shift', '.'], run: (s) => toggleLines(s, 'quote') },
  ],
  [
    { id: 'table', label: 'Table', icon: Table, run: table },
    { id: 'divider', label: 'Divider', icon: Minus, run: divider },
  ],
];

const ACTIONS = GROUPS.flat();

/** Shortcut lookup: "mod+shift+x" -> action, built from the `keys` above. */
const SHORTCUTS = new Map(
  ACTIONS.filter((action) => action.keys).map((action) => [action.keys!.join('+').toLowerCase(), action]),
);

/** Apple keyboards show ⌘ and use Meta for shortcuts; everyone else uses Ctrl. */
export const isApple =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

function keyLabel(key: string) {
  if (key === 'Mod') return isApple ? '⌘' : 'Ctrl';
  if (key === 'Shift') return isApple ? '⇧' : 'Shift';

  return key;
}

/** "Mod+B" for aria-keyshortcuts, which spells the modifier out. */
function ariaKeys(keys: string[]) {
  return keys.map((key) => (key === 'Mod' ? (isApple ? 'Meta' : 'Control') : key)).join('+');
}

/**
 * Replaces the textarea's selection through the browser's own editing, so it lands on the
 * undo stack and fires `input` (React's onChange) like typing. Falls back to setting the
 * value where the browser has no insertText command.
 */
function applyEdit(textarea: HTMLTextAreaElement, edit: Edit, onChange: (value: string) => void) {
  textarea.focus();
  textarea.setSelectionRange(edit.from, edit.to);

  const done =
    edit.insert === ''
      ? edit.from === edit.to || document.execCommand('delete')
      : document.execCommand('insertText', false, edit.insert);

  if (!done) {
    textarea.setRangeText(edit.insert, edit.from, edit.to, 'end');
    onChange(textarea.value);
  }

  textarea.setSelectionRange(...edit.select);
}

function selectionOf(textarea: HTMLTextAreaElement): Selection {
  return { value: textarea.value, start: textarea.selectionStart, end: textarea.selectionEnd };
}

/**
 * Keyboard handling for the textarea: the formatting shortcuts, and Enter continuing a
 * list. Hand the returned function to the textarea's onKeyDown.
 */
export function useMarkdownKeys(textarea: RefObject<HTMLTextAreaElement | null>, onChange: (value: string) => void) {
  return (event: KeyboardEvent<HTMLTextAreaElement>) => {
    const element = textarea.current;
    // Leave keys alone while an input method is composing a character.
    if (!element || event.nativeEvent.isComposing) return;

    const mod = isApple ? event.metaKey : event.ctrlKey;

    if (mod && !event.altKey) {
      // Layout-independent where it matters: Shift+7 is "&" or "/" depending on the keyboard,
      // and the Turkish "ı" key sits where I is.
      const key = /^(Digit\d|Period)$/.test(event.code)
        ? event.code === 'Period'
          ? '.'
          : event.code.slice(-1)
        : event.key.toLocaleLowerCase('en') === 'ı'
          ? 'i'
          : event.key.toLowerCase();
      const action = SHORTCUTS.get(['mod', event.shiftKey && 'shift', key].filter(Boolean).join('+'));

      if (action) {
        event.preventDefault();
        // The admin sidebar toggles on Mod+B from a window listener; in here, B means bold.
        event.stopPropagation();
        applyEdit(element, action.run(selectionOf(element)), onChange);
      }

      return;
    }

    if (event.key === 'Enter' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const edit = continueList(selectionOf(element));

      if (edit) {
        event.preventDefault();
        applyEdit(element, edit, onChange);
      }
    }
  };
}

/**
 * The button row. One tab stop: arrow keys move between the buttons (the ARIA toolbar
 * pattern), so tabbing from the title into the body is not twenty presses long.
 */
export function MarkdownToolbar({
  textarea,
  controls,
  onChange,
  className,
}: {
  textarea: RefObject<HTMLTextAreaElement | null>;
  /** The textarea's id, so assistive tech knows what the buttons act on. */
  controls: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ start: false, end: false });

  // On narrow screens the row scrolls sideways: an edge fades while there is more past it.
  function measure() {
    const element = scroller.current;
    if (!element) return;
    const start = element.scrollLeft > 1;
    const end = element.scrollLeft + element.clientWidth < element.scrollWidth - 1;
    setFade((current) => (current.start === start && current.end === end ? current : { start, end }));
  }

  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const mask = `linear-gradient(to right, ${fade.start ? 'transparent, black 1.5rem' : 'black'}, ${fade.end ? 'black calc(100% - 1.5rem), transparent' : 'black'})`;

  function run(action: Action) {
    const element = textarea.current;
    if (element) applyEdit(element, action.run(selectionOf(element)), onChange);
  }

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const last = ACTIONS.length - 1;
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key];

    if (next === undefined) return;

    event.preventDefault();
    setActive(next);
    buttons.current[next]?.focus();
  }

  let index = -1;

  return (
    <div
      ref={scroller}
      role="toolbar"
      aria-label="Formatting"
      aria-controls={controls}
      onKeyDown={move}
      onScroll={measure}
      style={{ maskImage: mask }}
      className={cn('flex [scrollbar-width:none] items-center overflow-x-auto', className)}
    >
      {GROUPS.map((group, groupIndex) => (
        <div key={groupIndex} className="flex items-center">
          {groupIndex > 0 && <span aria-hidden="true" className="bg-border mx-1 h-4 w-px" />}
          {group.map((action) => {
            index += 1;
            const position = index;
            const Icon = action.icon;

            return (
              <Tooltip key={action.id}>
                <TooltipTrigger asChild>
                  <button
                    ref={(element) => {
                      buttons.current[position] = element;
                    }}
                    type="button"
                    tabIndex={position === active ? 0 : -1}
                    aria-label={action.label}
                    aria-keyshortcuts={action.keys ? ariaKeys(action.keys) : undefined}
                    // Keep the textarea's selection: a mouse press would otherwise move focus first.
                    onMouseDown={(event) => event.preventDefault()}
                    onFocus={() => setActive(position)}
                    onClick={() => run(action)}
                    className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 active:bg-muted/70 flex size-8 shrink-0 items-center justify-center transition-colors outline-none focus-visible:ring-[3px]"
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" sideOffset={6}>
                  {action.label}
                  {action.keys && (
                    <kbd
                      data-slot="kbd"
                      className="bg-background/15 text-background/80 ml-1 inline-flex items-center gap-0.5 px-1 py-px font-mono text-[0.625rem] font-medium"
                    >
                      {action.keys.map(keyLabel).join(isApple ? '' : '+')}
                    </kbd>
                  )}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      ))}
    </div>
  );
}
