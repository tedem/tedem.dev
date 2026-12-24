import type { CSSProperties } from 'react';

/*
 * Aven (github.com/tedem/aven), the owner's terminal theme, as the site's terminal wears it
 * (components/site/terminal.tsx): its colors, and the folders its prompt and Git shortcuts
 * work in. The colors are copied from `palette.json` in that repository; when they change
 * there, change them here.
 */

/** `light-dark()` picks by the element's color-scheme, so Aven follows the page's theme by itself. */
export const AVEN_COLORS = {
  '--term-bg': 'light-dark(#f6f9fc, #1c252d)',
  // The title bar is the Mac's, not Aven's.
  '--term-bar': 'light-dark(#ececec, #28282a)',
  '--term-title': 'light-dark(#4d4d4d, #a19f9f)',
  '--term-border': 'light-dark(#d6dbe0, #38424b)',
  '--term-fg': 'light-dark(#343c42, #b8c4cf)',
  '--term-strong': 'light-dark(#171e24, #e1edf8)',
  '--term-dim': 'light-dark(#5f676e, #919da7)',
  '--term-accent': 'light-dark(#057869, #51cab5)',
  '--term-cursor': 'light-dark(#43bba7, #51cab5)',
  '--term-selection': 'light-dark(#bfeae6, #1b494e)',
  '--term-red': 'light-dark(#ac454a, #e78485)',
  '--term-green': 'light-dark(#427723, #8cbf74)',
  '--term-yellow': 'light-dark(#896502, #dfb65f)',
  '--term-blue': 'light-dark(#116eb4, #6bb4f7)',
} as CSSProperties;

/** The five aqua tones of the welcome line. */
export const AVEN_TONES = [
  'light-dark(#057869, #51cab5)',
  'light-dark(#3a9489, #44a193)',
  'light-dark(#71b2ab, #367871)',
  'light-dark(#a6cecb, #2c5756)',
  'light-dark(#d2e6e6, #243e41)',
] as const;

type Commit = { hash: string; subject: string; at: number; refs?: string };

/** A folder the terminal can stand in: what its prompt, `gs`, and `gl` show there. */
export type TerminalFolder = {
  name: string;
  ahead: number;
  changes: readonly { staged: string; unstaged: string; file: string }[];
  /** Real commits, newest first; `at` in seconds since 1970. */
  commits: readonly Commit[];
};

export const TERMINAL_FOLDERS = {
  'tedem.dev': {
    name: 'tedem.dev',
    ahead: 0,
    changes: [],
    commits: [
      { hash: '9d8cdb8', at: 1797803425, refs: 'main', subject: 'feat: add product images to projects page' },
      { hash: '1af97d2', at: 1797803419, subject: 'feat: widen lone last product on home page' },
      { hash: '718d03e', at: 1797802828, subject: 'feat: apply Apple guidelines on touch screens' },
      { hash: 'd4b59f4', at: 1797776633, subject: 'feat: link showcase pages from Alpine page' },
      { hash: 'ae81a65', at: 1797776632, subject: 'feat: mark Flarum version of Alpine as out' },
    ],
  },
  // Where "Try Aven" on /projects opens: the same two example changes as in Aven's banner,
  // so every color of the prompt and of `gs` has something to show.
  aven: {
    name: 'aven',
    ahead: 1,
    changes: [
      { staged: 'A', unstaged: ' ', file: 'themes.json' },
      { staged: ' ', unstaged: 'M', file: 'README.md' },
    ],
    commits: [
      { hash: '7fb48ca', at: 1797791233, refs: 'main, tag: v0.4.0', subject: 'build: release 0.4.0' },
      { hash: '4fc8fb3', at: 1797791222, subject: 'chore: redraw banner in new colors' },
      { hash: 'bd53de9', at: 1797791222, subject: 'feat: open Apple Terminal windows in 16:9' },
      { hash: '02f1f30', at: 1797791221, subject: 'feat: switch to slate palette' },
      { hash: 'afb2a85', at: 1797785992, refs: 'tag: v0.3.0', subject: 'build: release 0.3.0' },
    ],
  },
} as const satisfies Record<string, TerminalFolder>;

export type TerminalFolderName = keyof typeof TERMINAL_FOLDERS;
