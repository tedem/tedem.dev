import { useActiveSection } from '@/hooks/use-active-section';
import { cn } from '@/lib/utils';
import { useState } from 'react';

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/**
 * The menu in the 213px side column (SIDEBAR_GRID): a card of links, the section being
 * read lifted into a pill of its own, as a sidebar selection on Apple's platforms.
 */
export default function SideNav({
  label,
  title,
  items,
  className,
}: {
  /** Accessible name of the menu, when there is no visible title. */
  label?: string;
  title?: string;
  items: readonly { id: string; label: string }[];
  className?: string;
}) {
  const [ids] = useState(() => items.map((item) => item.id));
  const active = useActiveSection(ids);

  return (
    <nav
      aria-label={title ? undefined : label}
      aria-labelledby={title ? 'side-nav-title' : undefined}
      className={className}
    >
      {title && (
        <p id="side-nav-title" className="text-muted-foreground mb-3 px-3.5 text-xs font-medium">
          {title}
        </p>
      )}
      <ul className="card flex flex-col gap-0.5 rounded-[1.5rem] p-2">
        {items.map(({ id, label: text }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? 'location' : undefined}
              className={cn(
                'text-muted-foreground hover:text-foreground aria-[current=location]:text-foreground hover:bg-foreground/[0.04] aria-[current=location]:bg-foreground/[0.07] block rounded-2xl px-3.5 py-2.5 text-sm/5 font-medium text-pretty transition-colors',
                focusRing,
              )}
            >
              {text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
