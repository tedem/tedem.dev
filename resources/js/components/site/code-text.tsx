/**
 * A message with its `backticked` terms set as code and its **starred** ones in bold, as in
 * Markdown: file names, and names of menus and settings. Where only plain text fits, use
 * `plainText`.
 */
export function CodeText({ children }: { children: string }) {
  // The capturing group keeps the terms: every odd part was between backticks.
  return children.split(/`([^`]+)`/).map((part, index) =>
    index % 2 === 1 ? (
      <code
        key={index}
        className="bg-muted text-foreground rounded-sm box-decoration-clone px-1 py-0.5 font-mono text-sm"
      >
        {part}
      </code>
    ) : (
      part
    ),
  );
}

/** The same message without the marks, for the JSON-LD. */
export function plainText(message: string): string {
  return message.replaceAll('`', '');
}
