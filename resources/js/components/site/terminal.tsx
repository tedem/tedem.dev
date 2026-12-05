import { THROW_LOGO_EVENT } from '@/components/site/draggable-mark';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { EMAIL, mailtoWithSubject } from '@/content/profile';
import { type Appearance, useAppearance } from '@/hooks/use-appearance';
import { useOwnerTime } from '@/hooks/use-owner-time';
import { type Locale, useLocale, useMessages, useRoutes } from '@/i18n';
import { readPreference, writePreference } from '@/lib/preference-storage';
import { playSound } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import { Maximize2, Minimize2, Minus, Moon, SquareTerminal, Sun, X } from 'lucide-react';
import { router, usePage } from '@inertiajs/react';
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

/** Dispatch this on `window` to open the terminal (the footer's button does). */
export const OPEN_TERMINAL_EVENT = 'tedem:open-terminal';

const COMMANDS = [
  'help',
  'ls',
  'cd',
  'cat',
  'ping',
  'date',
  'theme',
  'lang',
  'copy',
  'mail',
  'logo',
  'clear',
  'exit',
  'whoami',
  'echo',
  'sudo',
  'hello',
];

type Line = { id: number; kind: 'input' | 'output' | 'error'; content: ReactNode };

/** The user and host in the prompt and the title bar. */
const USER = 'tedem';
const HOST = 'tedem.dev';

type Scheme = 'dark' | 'light';

/** The terminal's own colours, separate from the site's theme (it can be light on a dark site). */
const SCHEMES: Record<Scheme, CSSProperties> = {
  dark: {
    '--term-bg': '#0c0c0c',
    '--term-bar': '#1a1a1a',
    '--term-fg': 'rgb(255 255 255 / 0.85)',
    '--term-dim': 'rgb(255 255 255 / 0.5)',
    '--term-border': 'rgb(255 255 255 / 0.1)',
    '--term-user': '#4ade80',
    '--term-path': '#60a5fa',
    '--term-error': '#fca5a5',
    '--term-cursor': 'rgb(255 255 255 / 0.85)',
  } as CSSProperties,
  light: {
    '--term-bg': '#fbfbfa',
    '--term-bar': '#ececeb',
    '--term-fg': '#1c1c1c',
    '--term-dim': 'rgb(0 0 0 / 0.5)',
    '--term-border': 'rgb(0 0 0 / 0.1)',
    '--term-user': '#15803d',
    '--term-path': '#1d4ed8',
    '--term-error': '#b91c1c',
    '--term-cursor': '#1c1c1c',
  } as CSSProperties,
};

/** `tedem@tedem.dev ~ %`, the way zsh prints it. */
function Prompt() {
  return (
    <span className="shrink-0 whitespace-pre">
      <span className="text-(color:--term-user)">
        {USER}@{HOST}
      </span>{' '}
      <span className="text-(color:--term-path)">~</span>
      <span className="text-(color:--term-dim)"> % </span>
    </span>
  );
}

/**
 * A small terminal over the page, opened with ⌘K / Ctrl+K or the footer's button. It moves
 * around the site and does a few chores with shell-like commands: `cd yazilar`, `theme dark`,
 * `copy email`, `ping medet` (answers by the owner's time of day), `logo` (throws the header
 * logo), and a few that are only there to be found. Tab completes a command, ↑ and ↓ walk
 * the history, Esc or `exit` closes it.
 *
 * It behaves like a Mac window: drag it by the title bar, double-click the bar to zoom.
 * The red light closes it and ends the session (the screen is cleared), the yellow one
 * minimises it to a small tab in the corner (the session waits there), the green one
 * zooms it to fill the window and back. Hovering the lights shows their symbols.
 */
export function Terminal() {
  const t = useMessages();
  const locale = useLocale();
  const routes = useRoutes();
  const { alternates } = usePage().props;
  const { updateAppearance } = useAppearance();
  const { city, clock, phase, offsetLabel } = useOwnerTime();

  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [value, setValue] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const [blackout, setBlackout] = useState(false);
  const [scheme, setScheme] = useState<Scheme>('dark');
  const [caret, setCaret] = useState(0);
  const [focused, setFocused] = useState(false);
  const [loginAt] = useState(() => new Date());
  const [minimized, setMinimized] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; originX: number; originY: number } | null>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const inputId = useId();

  // ⌘K / Ctrl+K anywhere, and the footer's button.
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setMinimized(false);
        setOpen((value) => !value);
      }
    };
    const onOpen = () => {
      setMinimized(false);
      setOpen(true);
    };

    document.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_TERMINAL_EVENT, onOpen);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_TERMINAL_EVENT, onOpen);
    };
  }, []);

  // The terminal's light or dark look is its own preference (lib/preference-storage.ts).
  useEffect(() => {
    if (readPreference('terminal-theme') === 'light') setScheme('light');
  }, []);

  const toggleScheme = () => {
    const next = scheme === 'dark' ? 'light' : 'dark';
    setScheme(next);
    playSound('click');
    writePreference('terminal-theme', next);
    input.current?.focus();
  };

  /** Red: the window goes and the session with it, as when a Mac terminal window is closed. */
  const close = () => {
    setOpen(false);
    setMinimized(false);
    setTimeout(() => {
      setLines([]);
      setValue('');
      setZoomed(false);
      setOffset({ x: 0, y: 0 });
    }, 200);
  };

  /** Yellow: out of the way, to a tab in the corner; everything on screen waits there. */
  const minimize = () => {
    setOpen(false);
    setMinimized(true);
    playSound('click');
  };

  const restore = () => {
    setMinimized(false);
    setOpen(true);
    playSound('click');
  };

  /** Green, or a double click on the title bar: fill the window, or go back. */
  const toggleZoom = () => {
    setZoomed((value) => !value);
    playSound('click');
    input.current?.focus();
  };

  // Moving the window by its title bar; it stays inside the browser window.
  const onBarPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (zoomed || event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, originX: offset.x, originY: offset.y };
  };

  const onBarPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    const element = windowRef.current;
    if (!state || !element) return;
    const box = element.getBoundingClientRect();
    // Where the window would be with no offset, to keep it on screen.
    const homeLeft = box.left - offset.x;
    const homeTop = box.top - offset.y;
    const x = state.originX + event.clientX - state.x;
    const y = state.originY + event.clientY - state.y;
    setOffset({
      x: Math.min(window.innerWidth - homeLeft - 80, Math.max(-homeLeft - box.width + 80, x)),
      y: Math.min(window.innerHeight - homeTop - 36, Math.max(-homeTop, y)),
    });
  };

  const onBarPointerUp = () => {
    drag.current = null;
  };

  /** Where the block cursor sits: the input's caret, read after every key and click. */
  const syncCaret = () => setCaret(input.current?.selectionStart ?? value.length);

  // Keep the newest line in view.
  useEffect(() => {
    screen.current?.scrollTo({ top: screen.current.scrollHeight });
  }, [lines]);

  /** The pages `cd` and `ls` know, by both languages' names. */
  const pages: { names: string[]; label: Record<Locale, string>; href: string }[] = [
    { names: ['~', '/', 'home', 'ana-sayfa', 'anasayfa'], label: { tr: '~', en: '~' }, href: routes.home().url },
    { names: ['about', 'hakkimda', 'hakkımda'], label: { tr: 'hakkimda', en: 'about' }, href: routes.about().url },
    { names: ['posts', 'yazilar', 'yazılar', 'blog'], label: { tr: 'yazilar', en: 'posts' }, href: routes.posts().url },
    {
      names: ['contact', 'iletisim', 'iletişim'],
      label: { tr: 'iletisim', en: 'contact' },
      href: routes.contact().url,
    },
    { names: ['privacy', 'gizlilik'], label: { tr: 'gizlilik', en: 'privacy' }, href: routes.privacy().url },
    { names: ['terms', 'kosullar', 'koşullar'], label: { tr: 'kosullar', en: 'terms' }, href: routes.terms().url },
  ];

  const print = (kind: Line['kind'], content: ReactNode) =>
    setLines((current) => [...current, { id: nextId.current++, kind, content }]);

  const visit = (href: string, label: string) => {
    print('output', t.terminal.going(label));
    setTimeout(() => {
      setOpen(false);
      router.visit(href);
    }, 250);
  };

  const run = (raw: string) => {
    const line = raw.trim();
    print('input', line);
    if (!line) return;

    const [command, ...args] = line.split(/\s+/);
    const rest = args.join(' ').toLowerCase();

    switch (command.toLowerCase()) {
      case 'help':
        print(
          'output',
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-0.5">
            {t.terminal.help.map(([name, description]) => (
              <div key={name} className="contents">
                <dt className="text-(color:--term-user)">{name}</dt>
                <dd className="text-(color:--term-dim)">{description}</dd>
              </div>
            ))}
          </dl>,
        );
        return;
      case 'ls':
        print('output', pages.map((page) => `${page.label[locale]}/`).join('  '));
        return;
      case 'cd': {
        const target = rest || '~';
        const page = target === '..' ? pages[0] : pages.find((candidate) => candidate.names.includes(target));
        if (!page) return print('error', t.terminal.noSuchPage(target));
        return visit(page.href, page.label[locale]);
      }
      case 'cat':
        if (['about', 'hakkimda', 'hakkımda', 'about.md', 'hakkimda.md'].includes(rest)) {
          return print('output', `${t.profile.lead} ${t.profile.body}`);
        }
        return print('error', t.terminal.noSuchFile(rest || '?'));
      case 'ping':
        return print('output', t.terminal.ping[phase ?? 'away']);
      case 'date':
      case 'time':
        return print('output', `${city} ${clock ? `${clock.hours}:${clock.minutes}` : '--:--'} (${offsetLabel})`);
      case 'theme': {
        if (!['light', 'dark', 'system'].includes(rest)) return print('error', t.terminal.themeUsage);
        updateAppearance(rest as Appearance);
        return print('output', t.terminal.themeSet(rest));
      }
      case 'lang': {
        if (rest !== 'tr' && rest !== 'en') return print('error', t.terminal.langUsage);
        const href = alternates?.[rest] ?? (rest === 'tr' ? '/' : '/en');
        return visit(href, rest);
      }
      case 'copy':
        navigator.clipboard
          .writeText(EMAIL)
          .then(() => {
            print('output', t.terminal.copied);
            playSound('pop');
          })
          .catch(() => print('error', `${t.terminal.copyFailed} ${EMAIL}`));
        return;
      case 'mail':
        print('output', t.terminal.mail);
        window.location.href = mailtoWithSubject(t.contact.emailSubject);
        return;
      case 'logo':
        print('output', t.terminal.logo);
        setTimeout(() => {
          setOpen(false);
          window.dispatchEvent(new Event(THROW_LOGO_EVENT));
        }, 300);
        return;
      case 'clear':
        setLines([]);
        return;
      case 'exit':
      case 'quit':
        close();
        return;
      case 'whoami':
        return print('output', t.terminal.whoami);
      case 'echo':
        return print('output', args.join(' '));
      case 'hello':
      case 'merhaba':
      case 'hi':
        return print('output', t.terminal.hello);
      case 'sudo':
        if (rest === 'hire tedem' || rest === 'hire medet') {
          print('output', t.terminal.hire);
          window.location.href = mailtoWithSubject(t.contact.emailSubject);
          return;
        }
        return print('error', t.terminal.sudo);
      case 'rm':
        if (rest.startsWith('-rf')) {
          setBlackout(true);
          setTimeout(() => {
            setBlackout(false);
            print('output', t.terminal.rm);
          }, 900);
          return;
        }
        return print('error', t.terminal.notFound(command));
      default:
        return print('error', t.terminal.notFound(command));
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!event.metaKey && !event.ctrlKey) playSound(event.key === 'Enter' ? 'click' : 'tick');

    if (event.key === 'Enter') {
      event.preventDefault();
      run(value);
      if (value.trim()) setHistory((current) => [...current, value.trim()]);
      setValue('');
      setCursor(null);
      return;
    }

    if (event.key === 'Tab') {
      event.preventDefault();
      const [word, ...others] = value.trimStart().split(' ');
      if (others.length > 0) return;
      const matches = COMMANDS.filter((name) => name.startsWith(word.toLowerCase()));
      if (matches.length === 1) setValue(`${matches[0]} `);
      else if (matches.length > 1) print('output', matches.join('  '));
      return;
    }

    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (history.length === 0) return;
      event.preventDefault();
      const up = event.key === 'ArrowUp';
      const next = cursor === null ? (up ? history.length - 1 : null) : up ? Math.max(0, cursor - 1) : cursor + 1;
      if (next === null || next >= history.length) {
        setCursor(null);
        setValue('');
      } else {
        setCursor(next);
        setValue(history[next]);
      }
      return;
    }

    if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      setLines([]);
    }
  };

  const lastLogin = new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(loginAt);
  const at = Math.min(caret, value.length);

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            input.current?.focus();
          }}
          ref={windowRef}
          style={{
            ...SCHEMES[scheme], // The dialog is centred with Tailwind's translate (the same CSS property), so the
            // drag offset is added to its -50%.
            translate: zoomed ? undefined : `calc(-50% + ${offset.x}px) ${offset.y}px`,
          }}
          className={cn(
            'gap-0 overflow-hidden rounded-none bg-(color:--term-bg) p-0 font-mono text-[0.8125rem]/6 text-(color:--term-fg) shadow-2xl ring-(color:--term-border)',
            zoomed
              ? 'top-3 right-3 bottom-3 left-3 flex w-auto max-w-none translate-x-0 translate-y-0 flex-col sm:max-w-none'
              : 'top-[20%] translate-y-0 sm:max-w-2xl',
          )}
        >
          {/* The window's title bar: drag it to move the window, double-click it to zoom. The
              three lights on the left, the title in the middle, the light / dark switch on
              the right. */}
          <div
            onPointerDown={onBarPointerDown}
            onPointerMove={onBarPointerMove}
            onPointerUp={onBarPointerUp}
            onPointerCancel={onBarPointerUp}
            onDoubleClick={(event) => {
              if (!(event.target as HTMLElement).closest('button')) toggleZoom();
            }}
            className={cn(
              'relative flex h-9 shrink-0 touch-none items-center border-b border-(color:--term-border) bg-(color:--term-bar) px-3 select-none',
              !zoomed && 'cursor-grab active:cursor-grabbing',
            )}
          >
            {/* Mac's lights: their symbols show while the pointer is over any of them. */}
            <div className="group/lights relative z-10 flex items-center gap-2">
              {[
                { label: t.terminal.close, onClick: close, color: 'bg-[#ff5f57]', icon: X },
                { label: t.terminal.minimize, onClick: minimize, color: 'bg-[#febc2e]', icon: Minus },
                {
                  label: zoomed ? t.terminal.unzoom : t.terminal.zoom,
                  onClick: toggleZoom,
                  color: 'bg-[#28c840]',
                  icon: zoomed ? Minimize2 : Maximize2,
                },
              ].map(({ label, onClick, color, icon: Icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onClick}
                  aria-label={label}
                  title={label}
                  className={cn(
                    'flex size-3 items-center justify-center rounded-full ring-1 ring-black/10 outline-none ring-inset focus-visible:ring-2 focus-visible:ring-(color:--term-path)',
                    color,
                  )}
                >
                  <Icon
                    className="size-2 text-black/60 opacity-0 group-focus-within/lights:opacity-100 group-hover/lights:opacity-100"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>

            <DialogTitle className="pointer-events-none absolute inset-x-0 text-center font-mono text-xs font-normal text-(color:--term-dim)">
              {USER}@{HOST} — zsh — 80×24
            </DialogTitle>

            <button
              type="button"
              onClick={toggleScheme}
              aria-label={scheme === 'dark' ? t.terminal.light : t.terminal.dark}
              title={scheme === 'dark' ? t.terminal.light : t.terminal.dark}
              className="relative ml-auto flex size-8 items-center justify-center text-(color:--term-dim) transition-colors outline-none hover:text-(color:--term-fg) focus-visible:ring-2 focus-visible:ring-(color:--term-path) sm:size-6"
            >
              {scheme === 'dark' ? (
                <Sun className="size-3.5" aria-hidden="true" />
              ) : (
                <Moon className="size-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
          <DialogDescription className="sr-only">{t.terminal.welcome}</DialogDescription>

          <div
            ref={screen}
            onClick={() => input.current?.focus()}
            className={cn(
              'flex min-h-64 flex-col overflow-y-auto px-4 py-3',
              zoomed ? 'flex-1' : 'max-h-[min(24rem,60dvh)]',
            )}
            aria-live="polite"
          >
            <p className="text-(color:--term-dim)">{t.terminal.lastLogin(lastLogin)}</p>
            <p className="mb-2 text-(color:--term-dim)">{t.terminal.welcome}</p>

            {lines.map((line) => (
              <div
                key={line.id}
                className={cn('break-words whitespace-pre-wrap', line.kind === 'error' && 'text-(color:--term-error)')}
              >
                {line.kind === 'input' ? (
                  <>
                    <Prompt />
                    {line.content}
                  </>
                ) : (
                  line.content
                )}
              </div>
            ))}

            <div className="flex items-start">
              <label htmlFor={inputId}>
                <Prompt />
                <span className="sr-only">{t.terminal.inputLabel}</span>
              </label>
              {/* The real input is invisible on top; under it, the same text with a block
                  cursor at the caret, which blinks while the terminal has focus. */}
              <div className="relative min-w-0 flex-1">
                <div aria-hidden="true" className="break-all whitespace-pre-wrap">
                  {value.slice(0, at)}
                  <span
                    className={cn(
                      'inline-block min-w-[1ch]',
                      focused
                        ? 'bg-(color:--term-cursor) text-(color:--term-bg) motion-safe:animate-[terminal-blink_1.1s_steps(1)_infinite]'
                        : 'outline outline-1 -outline-offset-1 outline-(color:--term-cursor)',
                    )}
                  >
                    {value[at] ?? '\u00a0'}
                  </span>
                  {value.slice(at + 1)}
                </div>
                <input
                  ref={input}
                  id={inputId}
                  value={value}
                  onChange={(event) => {
                    setValue(event.target.value);
                    setCaret(event.target.selectionStart ?? event.target.value.length);
                  }}
                  onKeyDown={onKeyDown}
                  onKeyUp={syncCaret}
                  onSelect={syncCaret}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className="absolute inset-0 w-full bg-transparent text-transparent caret-transparent outline-none selection:bg-(color:--term-path)/30"
                />
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Minimised: a tab in the corner, above the phone tab bar, that brings it back. */}
      {minimized && !open && (
        <button
          type="button"
          onClick={restore}
          style={SCHEMES[scheme]}
          className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 fixed right-4 bottom-4 z-50 flex h-9 items-center gap-2 border border-(color:--term-border) bg-(color:--term-bar) px-3 font-mono text-xs text-(color:--term-fg) shadow-lg transition-colors outline-none hover:bg-(color:--term-bg) focus-visible:ring-2 focus-visible:ring-(color:--term-path) max-md:bottom-[calc(4.75rem+env(safe-area-inset-bottom))]"
        >
          <SquareTerminal className="size-4 text-(color:--term-user)" aria-hidden="true" />
          {USER}@{HOST}
          <span className="sr-only">{t.terminal.restore}</span>
        </button>
      )}

      {/* rm -rf /: the screen goes dark for a moment. */}
      {blackout && <div aria-hidden="true" className="fixed inset-0 z-[100] bg-black" />}
    </>
  );
}
