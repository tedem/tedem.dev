import { cn } from '@/lib/utils';

/**
 * An address ends before an apostrophe, which begins a Turkish suffix ("tedem.dev'de"), before
 * the end of a sentence, and before a bracket that it didn't open itself.
 */
const ADDRESS = /(https?:\/\/(?:\([^\s<>"'()]*\)|[^\s<>"'()])*(?:\([^\s<>"'()]*\)|[^\s<>"'().,;:!?\]]))/;

/** A plain text whose web addresses are links, each opening in a new tab. */
export default function LinkedText({ text, newTab, className }: { text: string; newTab: string; className?: string }) {
  // Split by a pattern with one group, every second part is what the group matched.
  return text.split(ADDRESS).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className={cn('underline underline-offset-4', className)}
      >
        {part.replace(/^https?:\/\/(www\.)?|\/$/g, '')}
        <span className="sr-only"> {newTab}</span>
      </a>
    ),
  );
}
