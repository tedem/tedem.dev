import { useActiveSection } from '@/hooks/use-active-section';
import { cn } from '@/lib/utils';
import { useState } from 'react';

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/**
 * The menu in the 213px side column (SIDEBAR_GRID), as on laravel.com/cloud: plain links,
 * the section being read in ink with a bar on the frame's left rule. Place it in an
 * element with 32px side padding (px-8) so the bar meets the rule.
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
        <p id="side-nav-title" className="text-muted-foreground mb-6 text-xs font-medium">
          {title}
        </p>
      )}
      <ul className="flex flex-col gap-4">
        {items.map(({ id, label: text }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? 'location' : undefined}
              className={cn(
                'text-subtle hover:text-foreground aria-[current=location]:text-foreground relative block text-sm/5 font-medium text-pretty transition-colors',
                'aria-[current=location]:before:bg-foreground before:absolute before:inset-y-0 before:-left-[calc(2rem+1px)] before:w-0.5',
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
