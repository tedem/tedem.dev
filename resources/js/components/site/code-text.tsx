/**
 * A message with its `backticked` terms set as code, as in Markdown: file names and the like
 * in a product's summary. Where only plain text fits, use `plainText`.
 */
export function CodeText({ children }: { children: string }) {
  // The capturing group keeps the terms: every odd part was between backticks.
  return children.split(/`([^`]+)`/).map((part, index) =>
    index % 2 === 1 ? (
      <code
        key={index}
        className="bg-muted text-foreground rounded-[0.4em] box-decoration-clone px-1 py-0.5 font-mono text-[0.875em]"
      >
        {part}
      </code>
    ) : (
      part
    ),
  );
}

/** The same message without the backticks, for the JSON-LD. */
export function plainText(message: string): string {
  return message.replaceAll('`', '');
}
