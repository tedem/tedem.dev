/**
 * A message with its `backticked` terms set as code and its **starred** ones in bold, as in
 * Markdown: file names, and names of menus and settings. Where only plain text fits, use
 * `plainText`.
 */
export function CodeText({ children }: { children: string }) {
  // The capturing group keeps the marked terms: Every odd part is one of them.
  return children.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, index) => {
    if (index % 2 === 0) return part;

    return part.startsWith('`') ? (
      <code
        key={index}
        className="bg-muted text-foreground rounded-sm box-decoration-clone px-1 py-0.5 font-mono text-sm"
      >
        {part.slice(1, -1)}
      </code>
    ) : (
      <strong key={index} className="text-foreground font-medium">
        {part.slice(2, -2)}
      </strong>
    );
  });
}

/** The same message without the marks, for the JSON-LD. */
export function plainText(message: string): string {
  return message.replaceAll('`', '').replaceAll('**', '');
}
