/*
 * The folders that the prompt and Git shortcuts of the site's terminal work in
 * (components/site/terminal.tsx). It wears Aven (github.com/tedem/aven), the owner's terminal
 * theme, whose colors are the `aven` class in app.css.
 */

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
