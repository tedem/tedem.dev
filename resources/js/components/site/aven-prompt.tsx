/**
 * Aven's prompt: folder, branch, changed files, then an arrow that turns red after a command
 * that failed (`tedem.dev main ❯`, `aven main ±2 ❯`). Inside a box with the `aven` class.
 */
export function AvenPrompt({ name, changes, code }: { name: string; changes: number; code: number }) {
  return (
    <span className="shrink-0 whitespace-pre">
      <span className="font-bold text-(color:--term-accent)">{name}</span>{' '}
      <span className="text-(color:--term-blue)">main</span>{' '}
      {changes > 0 && <span className="text-(color:--term-yellow)">±{changes} </span>}
      <span className={code ? 'text-(color:--term-red)' : 'text-(color:--term-accent)'}>
        {/* JetBrains Mono's ❯, drawn: The web version of the font leaves it out. */}
        <svg viewBox="0 0 8 14" className="inline-block h-[1.1em] w-[1ch] align-[-0.15em]" aria-hidden="true">
          <path d="M1.5 1h3L7 7l-2.5 6h-3L4 7z" fill="currentColor" />
        </svg>{' '}
      </span>
    </span>
  );
}
