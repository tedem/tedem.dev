import { AvenPrompt } from '@/components/site/aven-prompt';
import { THROW_LOGO_EVENT } from '@/components/site/draggable-mark';
import { isTerminalKey, OPEN_TERMINAL_EVENT } from '@/components/site/terminal-opener';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/ui/dialog';
import { TERMINAL_FOLDERS, type TerminalFolder, type TerminalFolderName } from '@/content/aven';
import { EMAIL, mailtoWithSubject } from '@/content/profile';
import { FEATURED_PROJECTS } from '@/content/projects';
import { type Appearance, useAppearance } from '@/hooks/use-appearance';
import { useOwnerTime } from '@/hooks/use-owner-time';
import { type Locale, type Messages, useLocale, useMessages, useRoutes } from '@/i18n';
import { readPreference, writePreference } from '@/lib/preference-storage';
import { playSound } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import { Folder, Maximize2, Minimize2, Minus, Moon, SquareTerminal, Sun, X } from 'lucide-react';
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
  'gs',
  'gl',
  'p',
  'aven',
];

/** Commands that work but aren't offered by Tab. */
const HIDDEN_COMMANDS = ['time', 'quit', 'merhaba', 'hi', 'rm', 'git'];

const isCommand = (word: string) => [...COMMANDS, ...HIDDEN_COMMANDS].includes(word.toLowerCase());

/** The prompt a command was typed at: its folder, and the exit code of the command before it. */
type PromptState = { folder: TerminalFolderName; code: number };

type Line = { id: number; kind: 'input' | 'output' | 'error'; content: ReactNode; text?: string; prompt?: PromptState };

/** The user and host on the tab it's minimized to; the welcome line has the user too. */
const USER = 'tedem';
const HOST = 'tedem.dev';

type Scheme = 'dark' | 'light';

/** How much of the screen has to go, in pixels, to be a keyboard and not a browser's own bar. */
const KEYBOARD_MIN = 120;

/** How far the window may be from its place, so that its title bar can always be reached. */
function keepInView({ x, y }: { x: number; y: number }, element: HTMLElement) {
  // Its place, as the dialog's classes set it: centered, a fifth of the way down or, on touch, at the top.
  const left = (window.innerWidth - element.offsetWidth) / 2;
  const top = element.offsetTop;

  return {
    x: Math.min(window.innerWidth - left - 80, Math.max(80 - left - element.offsetWidth, x)),
    y: Math.min(window.innerHeight - top - 36, Math.max(-top, y)),
  };
}

/** The prompt in one of the terminal's folders. */
function Prompt({ folder, code }: PromptState) {
  const { name, changes } = TERMINAL_FOLDERS[folder];

  return <AvenPrompt name={name} changes={changes.length} code={code} />;
}

/** The exit code at the right edge of the line, only when the last command failed. */
function ExitCode({ code }: { code: number }) {
  if (!code) return null;

  return <span className="ml-auto shrink-0 pl-4 text-(color:--term-red)">✗ {code}</span>;
}

/** A typed command, its first word green when it's a command and red when it isn't. */
function Command({ children }: { children: string }) {
  const [, space, word, rest] = /^(\s*)(\S*)([\s\S]*)$/.exec(children) ?? ['', '', '', children];

  return (
    <>
      {space}
      <span className={isCommand(word) ? 'text-(color:--term-green)' : 'text-(color:--term-red)'}>{word}</span>
      {rest}
    </>
  );
}

/** `gs`: the branch, how far it is from its upstream, and the changed files. */
function GitStatus({ folder, t }: { folder: TerminalFolder; t: Messages }) {
  return (
    <>
      <span className="text-(color:--term-blue)">main</span>
      <span className="text-(color:--term-dim)">
        {'  '}origin/main{folder.ahead > 0 && ` · ${folder.ahead} ${t.terminal.git.ahead}`}
      </span>
      {'\n'}
      {folder.changes.length === 0
        ? t.terminal.git.clean
        : folder.changes.map(({ staged, unstaged, file }, index) => (
            <span key={file}>
              {index > 0 && '\n'}
              <span className="text-(color:--term-green)">{staged}</span>
              <span className="text-(color:--term-yellow)">{unstaged}</span> {file}
            </span>
          ))}
    </>
  );
}

/** "5m", "3h", "2w": how long ago, as short as Aven writes it. */
function shortAge(at: number, units: Messages['terminal']['git']['ago']) {
  const seconds = Date.now() / 1000 - at;
  const steps = [31_536_000, 2_592_000, 604_800, 86_400, 3600, 60];
  const index = steps.findIndex((step) => seconds >= step);

  return index === -1 ? units.now : `${Math.floor(seconds / steps[index])}${units.steps[index]}`;
}

/** `gl`: the latest commits, one line each; a long subject is cut short, as Aven does. */
function GitLog({ folder, count, t }: { folder: TerminalFolder; count: number; t: Messages }) {
  return folder.commits.slice(0, count).map(({ hash, subject, at, refs }) => (
    <span key={hash} className="flex gap-[1ch]">
      <span className="text-(color:--term-yellow)">{hash}</span>
      <span className="truncate">{subject}</span>
      <span className="shrink-0 pl-[1ch] text-(color:--term-dim)">{shortAge(at, t.terminal.git.ago)}</span>
      {refs && <span className="shrink-0 pl-[1ch] text-(color:--term-accent) max-sm:hidden">{refs}</span>}
    </span>
  ));
}

/**
 * A small terminal over the page, fetched at the first request (terminal-opener.tsx) and opened with ⌘K / Ctrl+K, the footer's button, or "Try Aven"
 * on /projects. It's set up with Aven, the owner's terminal theme: its colors (light or dark
 * with the page), welcome line, prompt, `gs` / `gl` / `p` shortcuts, commands colored as they
 * are typed, and the rest of an earlier command offered in gray (→ takes it). It moves
 * around the site and does a few chores with shell-like commands: `cd yazilar`, `theme dark`,
 * `copy email`, `ping medet` (answers by the owner's time of day), `logo` (throws the header
 * logo), and a few that are only there to be found. Tab completes a command, ↑ and ↓ walk
 * the earlier commands that start with what is typed, Esc or `exit` closes it.
 *
 * It behaves like a Mac window: Drag it by the title bar, double-click the bar to zoom.
 * The red light closes it and ends the session (the screen is cleared), the yellow one
 * minimizes it to a small tab in the corner (the session waits there), the green one
 * zooms it to fill the window and back. Hovering the lights shows their symbols.
 */
export function Terminal() {
  const t = useMessages();
  const locale = useLocale();
  const routes = useRoutes();
  const { alternates } = usePage().props;
  const { resolvedAppearance, updateAppearance } = useAppearance();
  const { city, timeLabel, phase, sleepsIn, offsetLabel } = useOwnerTime();

  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [value, setValue] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  /** Walking the history: where it stands, and what was typed before it began. */
  const [cursor, setCursor] = useState<{ index: number; typed: string } | null>(null);
  const [folder, setFolder] = useState<TerminalFolderName>('tedem.dev');
  const [code, setCode] = useState(0);
  /** A command to run as if typed, once the terminal has opened. */
  const [queued, setQueued] = useState<string | null>(null);
  const [blackout, setBlackout] = useState(false);
  /** The visitor's own choice for the terminal; without one it follows the page's theme. */
  const [ownScheme, setOwnScheme] = useState<Scheme | null>(null);
  const scheme = ownScheme ?? resolvedAppearance;
  const [caret, setCaret] = useState(0);
  const [focused, setFocused] = useState(false);
  const [loginAt] = useState(() => new Date());
  const [minimized, setMinimized] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  /** How much of the screen a phone's keyboard leaves, in pixels; no CSS unit knows it. */
  const [seen, setSeen] = useState<number | null>(null);
  const drag = useRef<{ x: number; y: number; originX: number; originY: number } | null>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  /** Has the focus back in the end, also when the window was a tab in the corner in between. */
  const opener = useRef<HTMLElement>(null);
  const restored = useRef(false);
  const inputId = useId();

  // ⌘K / Ctrl+K anywhere but in another text field, and the footer's button.
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (!isTerminalKey(event, input.current)) return;
      event.preventDefault();
      setMinimized(false);
      setOpen((value) => !value);
    };
    const onOpen = (event: Event) => {
      setMinimized(false);
      setOpen(true);
      if (event instanceof CustomEvent && event.detail?.tryAven) {
        setLines([]);
        setValue('');
        setCode(0);
        setFolder('aven');
        setQueued('gs');
      }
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
    const stored = readPreference('terminal-theme');
    if (stored === 'light' || stored === 'dark') setOwnScheme(stored);
  }, []);

  const toggleScheme = () => {
    const next = scheme === 'dark' ? 'light' : 'dark';
    // Back at the page's theme there is nothing to remember: It follows the page again.
    const own = next === resolvedAppearance ? null : next;
    setOwnScheme(own);
    playSound('click');
    writePreference('terminal-theme', own);
    input.current?.focus();
  };

  /** Red: The window goes and the session with it, as when a Mac terminal window is closed. */
  const close = () => {
    setOpen(false);
    setMinimized(false);
    setTimeout(() => {
      setLines([]);
      setValue('');
      setCode(0);
      setFolder('tedem.dev');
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
    restored.current = true;
    setMinimized(false);
    setOpen(true);
    playSound('click');
  };

  /** Green, or a double click on the title bar: Fill the window, or go back. */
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
    const x = state.originX + event.clientX - state.x;
    const y = state.originY + event.clientY - state.y;
    setOffset(keepInView({ x, y }, element));
  };

  // It also stays there when the browser window gets smaller, even while this one is closed
  // (onOpenAutoFocus below) or fills it.
  useEffect(() => {
    if (!open || zoomed) return;
    const keep = () => {
      const element = windowRef.current;
      if (element) setOffset((current) => keepInView(current, element));
    };

    keep();
    window.addEventListener('resize', keep);
    return () => window.removeEventListener('resize', keep);
  }, [open, zoomed]);

  useEffect(() => {
    const view = window.visualViewport;
    if (!open || !view) return;
    // Zooming in with two fingers makes it smaller too, but leaves the window as it is.
    const measure = () => setSeen(Math.round(view.height * view.scale));

    measure();
    view.addEventListener('resize', measure);
    return () => view.removeEventListener('resize', measure);
  }, [open]);

  const onBarPointerUp = () => {
    drag.current = null;
  };

  /** Where the block cursor sits: the input's caret, read after every key and click. */
  const syncCaret = () => setCaret(input.current?.selectionStart ?? value.length);

  // Keep the newest line in view.
  useEffect(() => {
    screen.current?.scrollTo({ top: screen.current.scrollHeight });
  }, [lines]);

  // Also when the keyboard comes, but not when it goes: Whoever scrolled up to read stays there.
  const seenBefore = useRef<number | null>(null);
  useEffect(() => {
    if (seen !== null && (seenBefore.current ?? 0) - seen > KEYBOARD_MIN) {
      screen.current?.scrollTo({ top: screen.current.scrollHeight });
    }
    seenBefore.current = seen;
  }, [seen]);

  /** The pages `cd` and `ls` know, by both languages' names. */
  const pages: { names: string[]; label: Record<Locale, string>; href: string }[] = [
    { names: ['~', '/', 'home', 'ana-sayfa', 'anasayfa'], label: { tr: '~', en: '~' }, href: routes.home().url },
    { names: ['about', 'hakkimda', 'hakkımda'], label: { tr: 'hakkimda', en: 'about' }, href: routes.about().url },
    {
      names: ['projects', 'projeler'],
      label: { tr: 'projeler', en: 'projects' },
      href: routes.projects().url,
    },
    { names: ['posts', 'yazilar', 'yazılar', 'blog'], label: { tr: 'yazilar', en: 'posts' }, href: routes.posts().url },
    {
      names: ['workshop', 'atolye', 'atölye'],
      label: { tr: 'atolye', en: 'workshop' },
      href: routes.workshop().url,
    },
    { names: ['ask', 'sor', 'soru-sor'], label: { tr: 'sor', en: 'ask' }, href: routes.ask().url },
    {
      names: ['contact', 'iletisim', 'iletişim'],
      label: { tr: 'iletisim', en: 'contact' },
      href: routes.contact().url,
    },
    { names: ['privacy', 'gizlilik'], label: { tr: 'gizlilik', en: 'privacy' }, href: routes.privacy().url },
    { names: ['terms', 'kosullar', 'koşullar'], label: { tr: 'kosullar', en: 'terms' }, href: routes.terms().url },
  ];

  /** Prints under the command; an error also leaves its exit code for the next prompt. */
  const print = (kind: Line['kind'], content: ReactNode, exitCode = 1) => {
    setLines((current) => [...current, { id: nextId.current++, kind, content }]);
    if (kind === 'error') setCode(exitCode);
  };

  const visit = (href: string, label: string) => {
    print('output', t.terminal.going(label));
    setTimeout(() => {
      setOpen(false);
      router.visit(href);
    }, 250);
  };

  const run = (raw: string) => {
    const line = raw.trim();
    setLines((current) => [
      ...current,
      { id: nextId.current++, kind: 'input', content: line, text: line, prompt: { folder, code } },
    ]);
    setCode(0);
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
                <dt className="text-(color:--term-green)">{name}</dt>
                <dd className="text-(color:--term-dim)">{description}</dd>
              </div>
            ))}
          </dl>,
        );
        return;
      case 'ls':
        print(
          'output',
          <span className="text-(color:--term-blue)">{pages.map((page) => `${page.label[locale]}/`).join('  ')}</span>,
        );
        return;
      case 'cd': {
        const target = rest || '~';
        const page = target === '..' ? pages[0] : pages.find((candidate) => candidate.names.includes(target));
        if (!page) return print('error', t.terminal.noSuchPage(target));
        return visit(page.href, page.label[locale]);
      }
      case 'gs':
        return print('output', <GitStatus folder={TERMINAL_FOLDERS[folder]} t={t} />);
      case 'gl':
        if (rest && !/^[1-9]\d*$/.test(rest)) return print('error', t.terminal.git.usage);
        return print('output', <GitLog folder={TERMINAL_FOLDERS[folder]} count={Number(rest || 20)} t={t} />);
      case 'git':
        if (rest === 'status') return print('output', <GitStatus folder={TERMINAL_FOLDERS[folder]} t={t} />);
        if (rest === 'log') return print('output', <GitLog folder={TERMINAL_FOLDERS[folder]} count={20} t={t} />);
        return print('error', t.terminal.git.only);
      case 'p': {
        const names = Object.keys(TERMINAL_FOLDERS) as TerminalFolderName[];
        const wanted = rest.replace(/\/$/, '');
        if (!wanted) return print('output', <span className="text-(color:--term-blue)">{names.join('/  ')}/</span>);
        const found =
          names.find((name) => name.startsWith(wanted)) ?? names.find((name) => name.includes(wanted)) ?? null;
        if (!found) return print('error', t.terminal.noSuchProject(wanted));
        return setFolder(found);
      }
      case 'aven': {
        const aven = FEATURED_PROJECTS.find((project) => project.key === 'aven');
        return print(
          'output',
          <>
            {t.terminal.aven}
            {'\n\n'}
            <span className="text-(color:--term-green)">git</span> clone https://github.com/tedem/aven.git{'\n'}
            <span className="text-(color:--term-green)">cd</span> aven{'\n'}
            <span className="text-(color:--term-green)">./apple-terminal/install.sh</span>
            {'\n\n'}
            {[
              ['GitHub', aven?.url],
              ['VS Code', aven?.marketplace],
            ].map(([label, href], index) => (
              <span key={label}>
                {index > 0 && '  '}
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-sm text-(color:--term-blue) underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-(color:--term-blue)"
                >
                  {label}
                  <span className="sr-only"> {t.common.opensInNewTab}</span>
                </a>
              </span>
            ))}
          </>,
        );
      }
      case 'cat':
        if (['about', 'hakkimda', 'hakkımda', 'about.md', 'hakkimda.md'].includes(rest)) {
          return print('output', `${t.profile.lead} ${t.profile.body}`);
        }
        return print('error', t.terminal.noSuchFile(rest || '?'));
      case 'ping':
        return print('output', t.terminal.ping[sleepsIn ? 'weekend' : (phase ?? 'away')]);
      case 'date':
      case 'time':
        return print('output', `${city} ${timeLabel ?? '--:--'} (${offsetLabel})`);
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
        return print('error', t.terminal.notFound(command), 127);
      default:
        return print('error', t.terminal.notFound(command), 127);
    }
  };

  // "Try Aven": Its command runs once the screen is there, in the folder set with it.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- run() is new each time, and it stops at once without a command
  useEffect(() => {
    if (!open || queued === null) return;
    setQueued(null);
    run(queued);
  });

  /** Puts text on the line with the cursor after it. */
  const type = (text: string) => {
    setValue(text);
    setCaret(text.length);
  };

  /** The rest of the newest earlier command that starts with what is typed. */
  const suggestion =
    value && caret >= value.length
      ? (history.findLast((entry) => entry.startsWith(value) && entry !== value)?.slice(value.length) ?? '')
      : '';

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
      // Back to the window's buttons, and on from an empty line, as anywhere else.
      if (event.shiftKey || !value.trim()) return;
      event.preventDefault();
      // The dialog moves the focus on at Tab, even when the key is taken.
      event.stopPropagation();
      const [word, ...others] = value.trimStart().split(' ');
      if (word === 'p' && others.length === 1) {
        const name = Object.keys(TERMINAL_FOLDERS).find((candidate) => candidate.startsWith(others[0].toLowerCase()));
        if (name) type(`p ${name}`);
        return;
      }
      if (others.length > 0) return;
      const matches = COMMANDS.filter((name) => name.startsWith(word.toLowerCase()));
      if (matches.length === 1) type(`${matches[0]} `);
      else if (matches.length > 1) print('output', matches.join('  '));
      return;
    }

    if (suggestion && (event.key === 'ArrowRight' || event.key === 'End')) {
      event.preventDefault();
      type(value + suggestion);
      return;
    }

    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      if (history.length === 0) return;
      event.preventDefault();
      const typed = cursor?.typed ?? value;
      const from = cursor?.index ?? history.length;
      const matches = (entry: string) => entry.startsWith(typed);
      const index =
        event.key === 'ArrowUp'
          ? history.slice(0, from).findLastIndex(matches)
          : history.findIndex((entry, at) => at > from && matches(entry));
      if (index !== -1) {
        setCursor({ index, typed });
        type(history[index]);
      } else if (event.key === 'ArrowDown' && cursor) {
        setCursor(null);
        type(typed);
      }
      return;
    }

    if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      setLines([]);
    }
  };

  const today = new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(loginAt);
  const commandEnd = /^\s*\S*/.exec(value)?.[0].length ?? 0;
  const commandColor = isCommand(value.trim().split(/\s+/)[0])
    ? 'text-(color:--term-green)'
    : 'text-(color:--term-red)';
  /** Part of the line being typed, the command in its color and the rest plain. */
  const typedPart = (start: number, end: number) => (
    <>
      <span className={commandColor}>{value.slice(start, Math.min(end, commandEnd))}</span>
      {value.slice(Math.max(start, commandEnd), Math.max(end, commandEnd))}
    </>
  );
  const at = Math.min(caret, value.length);

  return (
    <>
      <Dialog backCloses open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const active = document.activeElement;
            if (active instanceof HTMLElement && active.tabIndex >= 0) opener.current = active;
            else if (!restored.current) opener.current = null;
            restored.current = false;
            input.current?.focus();
            const element = windowRef.current;
            if (element && !zoomed) setOffset((current) => keepInView(current, element));
          }}
          onCloseAutoFocus={(event) => {
            if (!opener.current?.isConnected) return;
            event.preventDefault();
            opener.current.focus({ preventScroll: true });
          }}
          ref={windowRef}
          data-scheme={ownScheme ?? undefined}
          style={
            {
              '--seen': seen === null ? undefined : `${seen}px`,
              // The dialog is centered with Tailwind's translate (the same CSS property), so the
              // drag offset is added to its -50%.
              translate: zoomed ? undefined : `calc(-50% + ${offset.x}px) ${offset.y}px`,
            } as CSSProperties
          }
          className={cn(
            'aven gap-0 overflow-hidden rounded-[16px] bg-(color:--term-bg) p-0 font-mono text-[0.8125rem]/6 text-(color:--term-fg) shadow-2xl ring-(color:--term-border)',
            zoomed
              ? 'top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] flex w-auto max-w-none translate-x-0 translate-y-0 flex-col sm:max-w-none pointer-coarse:max-h-[calc(var(--seen,100dvh)-1.5rem)]'
              : 'top-[20%] translate-y-0 sm:max-w-2xl pointer-coarse:top-[max(0.75rem,env(safe-area-inset-top))]',
          )}
        >
          {/* The window's title bar: Drag it to move the window, double-click it to zoom. Its
              measures are the Mac's own: 16px corners, 14px lights, and the folder and the title
              beside them; the light / dark switch on the right is the site's. */}
          <div
            onPointerDown={onBarPointerDown}
            onPointerMove={onBarPointerMove}
            onPointerUp={onBarPointerUp}
            onPointerCancel={onBarPointerUp}
            onDoubleClick={(event) => {
              if (!(event.target as HTMLElement).closest('button')) toggleZoom();
            }}
            className={cn(
              'relative flex h-8 shrink-0 touch-none items-center gap-3.5 border-b border-black/10 bg-(color:--term-bar) pr-2 pl-[9px] select-none pointer-coarse:h-11 pointer-coarse:pl-[15px]',
              !zoomed && 'cursor-grab active:cursor-grabbing',
            )}
          >
            {/* Mac's lights: Their symbols show while the pointer is over any of them. For a finger they
                always do, and stand 44px apart, so that each has an area of that size. */}
            <div className="group/lights relative z-10 flex items-center gap-[9px] pointer-coarse:gap-[30px]">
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
                    'touch-hit flex size-3.5 items-center justify-center rounded-full ring-1 ring-black/10 outline-none ring-inset focus-visible:ring-2 focus-visible:ring-(color:--term-blue)',
                    color,
                  )}
                >
                  <Icon
                    className="size-2 text-black/60 opacity-0 group-focus-within/lights:opacity-100 group-hover/lights:opacity-100 pointer-coarse:opacity-100"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>

            <DialogTitle className="sr-only">{t.terminal.title}</DialogTitle>
            <p
              aria-hidden="true"
              className="pointer-events-none flex min-w-0 items-center gap-1.5 font-sans text-[13px]/none font-semibold text-(color:--term-title)"
            >
              <Folder className="size-3.5 shrink-0 fill-[#6cbdf0] text-[#6cbdf0]" aria-hidden="true" />
              <span className="truncate">{TERMINAL_FOLDERS[folder].name} — -zsh — 80×24</span>
            </p>

            <button
              type="button"
              onClick={toggleScheme}
              aria-label={scheme === 'dark' ? t.terminal.light : t.terminal.dark}
              title={scheme === 'dark' ? t.terminal.light : t.terminal.dark}
              className="touch-hit relative ml-auto flex size-8 items-center justify-center text-(color:--term-dim) transition-colors outline-none hover:text-(color:--term-fg) focus-visible:ring-2 focus-visible:ring-(color:--term-blue) active:text-(color:--term-fg) sm:size-6"
            >
              {scheme === 'dark' ? (
                <Sun className="size-3.5" aria-hidden="true" />
              ) : (
                <Moon className="size-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
          <DialogDescription className="sr-only">{t.terminal.welcome}</DialogDescription>

          {/* A click anywhere goes to the line, which the keyboard is on from the start. */}
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
          <div
            ref={screen}
            onClick={() => input.current?.focus()}
            className={cn(
              'flex min-h-64 [scrollbar-width:thin] [scrollbar-color:var(--term-border)_transparent] flex-col overflow-y-auto px-4 py-3 pointer-coarse:min-h-0',
              zoomed
                ? 'flex-1'
                : 'max-h-[min(24rem,60dvh)] pointer-coarse:max-h-[min(24rem,calc(var(--seen,100dvh)-6rem))]',
            )}
            aria-live="polite"
          >
            {/* Aven's welcome line: five aqua tones, the name, the date. */}
            <p className="flex flex-wrap items-center gap-x-[2ch]">
              <span className="flex" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((tone) => (
                  <span key={tone} className="h-5 w-[2ch]" style={{ background: `var(--term-tone-${tone})` }} />
                ))}
              </span>
              <span className="font-bold text-(color:--term-strong)">{USER}</span>
              <span className="text-(color:--term-dim)">{today}</span>
            </p>
            <p className="mt-1 mb-6 text-(color:--term-dim)">{t.terminal.welcome}</p>

            {lines.map((line, index) => (
              <div
                key={line.id}
                className={cn(
                  'break-words whitespace-pre-wrap',
                  // A blank line between commands, but not after an empty one.
                  line.kind === 'input' && index > 0 && lines[index - 1].content !== '' && 'mt-6',
                )}
              >
                {line.kind === 'input' && line.prompt ? (
                  <span className="flex">
                    <Prompt {...line.prompt} />
                    <span className="min-w-0">
                      <Command>{line.text ?? ''}</Command>
                    </span>
                    <ExitCode code={line.prompt.code} />
                  </span>
                ) : (
                  line.content
                )}
              </div>
            ))}

            <div
              className={cn('flex items-start', lines.length > 0 && lines[lines.length - 1].content !== '' && 'mt-6')}
            >
              <label htmlFor={inputId}>
                <Prompt folder={folder} code={code} />
                <span className="sr-only">{t.terminal.inputLabel}</span>
              </label>
              {/* The real input is invisible on top; under it, the same text with a block
                  cursor at the caret, hollow while the terminal has no focus. At least 16 px on
                  touch, as iPhones zoom in on a field with smaller text. */}
              <div className="pointer-coarse:field-text relative min-w-0 flex-1">
                <div aria-hidden="true" className="break-all whitespace-pre-wrap">
                  {typedPart(0, at)}
                  <span
                    className={cn(
                      'inline-block min-w-[1ch]',
                      focused
                        ? 'bg-(color:--term-cursor) text-(color:--term-bg)'
                        : 'outline outline-1 -outline-offset-1 outline-(color:--term-cursor)',
                    )}
                  >
                    {value[at] ?? (suggestion ? suggestion[0] : '\u00a0')}
                  </span>
                  {typedPart(at + 1, value.length)}
                  {suggestion && <span className="text-(color:--term-dim)">{suggestion.slice(1)}</span>}
                </div>
                <input
                  ref={input}
                  id={inputId}
                  value={value}
                  onChange={(event) => {
                    setValue(event.target.value);
                    setCursor(null);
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
                  className="absolute inset-0 w-full bg-transparent text-transparent caret-transparent outline-none selection:bg-(color:--term-selection)"
                />
              </div>
              <ExitCode code={code} />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Minimized: a tab in the corner, above the phone tab bar, that brings it back. */}
      {minimized && !open && (
        <button
          type="button"
          onClick={restore}
          data-scheme={ownScheme ?? undefined}
          className="aven touch-hit motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex h-9 items-center gap-2 rounded-full border border-(color:--term-border) bg-(color:--term-bg) pr-4 pl-3 font-mono text-sm text-(color:--term-fg) shadow-lg transition-colors outline-none hover:border-(color:--term-accent) focus-visible:ring-2 focus-visible:ring-(color:--term-blue) active:border-(color:--term-accent) max-md:bottom-[calc(84px+env(safe-area-inset-bottom))] print:hidden"
        >
          <SquareTerminal className="size-4 text-(color:--term-accent)" aria-hidden="true" />
          {USER}@{HOST}
          <span className="sr-only">{t.terminal.restore}</span>
        </button>
      )}

      {/* rm -rf /: The screen goes dark for a moment. */}
      {blackout && <div aria-hidden="true" className="fixed inset-0 z-[100] bg-black" />}
    </>
  );
}
