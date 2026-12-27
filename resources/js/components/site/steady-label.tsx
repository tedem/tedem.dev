import { cn } from '@/lib/utils';

/**
 * The label of a button that says something else for a while, such as "Copied". All of its texts
 * lie on one another, so the button is always as wide as the longest and nothing beside it moves. For
 * labels that are longest at rest: Beside a short one, room for a longer would look like a mistake.
 */
export function SteadyLabel({ labels, shown }: { labels: readonly string[]; shown: string }) {
  return (
    <span className="inline-grid justify-items-center">
      {labels.map((label) => (
        <span
          key={label}
          aria-hidden={label !== shown || undefined}
          className={cn('col-start-1 row-start-1', label !== shown && 'invisible')}
        >
          {label}
        </span>
      ))}
    </span>
  );
}
