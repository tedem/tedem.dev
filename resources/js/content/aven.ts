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
  /**
   * Real commits, newest first; `at` in seconds since 1970. They're written by hand, so change
   * them after a release, and when a history is rewritten.
   */
  commits: readonly Commit[];
};

export const TERMINAL_FOLDERS = {
  'tedem.dev': {
    name: 'tedem.dev',
    ahead: 0,
    changes: [],
    commits: [
      { hash: 'd573d37', at: 1798312060, refs: 'main', subject: 'fix: make room for every live project on road' },
      { hash: '979cb15', at: 1798312059, subject: 'feat: show hiking forum on Alpine page' },
      { hash: '5895720', at: 1798312057, subject: 'feat: offer Alpine Pro for Flarum by email' },
      { hash: '3680a9a', at: 1798312056, subject: 'fix: name MyBB on buttons that buy Alpine' },
      { hash: 'c68f0c8', at: 1798312055, subject: 'feat: link unreleased sites to workshop' },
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
      { hash: '24faf19', at: 1798229658, refs: 'main, tag: v0.5.0', subject: 'chore: release 0.5.0' },
      { hash: '447a988', at: 1798229510, subject: 'feat: redraw icon of VS Code extension' },
      { hash: '1874e95', at: 1798140302, subject: 'chore: redraw banner in house style' },
      { hash: '222315d', at: 1798139865, subject: 'feat: write ellipses as three periods' },
      { hash: '27f3fc4', at: 1798139864, subject: 'docs: align texts with writing style' },
    ],
  },
} as const satisfies Record<string, TerminalFolder>;

export type TerminalFolderName = keyof typeof TERMINAL_FOLDERS;
