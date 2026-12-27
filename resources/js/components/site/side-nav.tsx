import { useActiveSection, useSectionPercent } from '@/hooks/use-active-section';
import { cn } from '@/lib/utils';
import { useState } from 'react';

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/**
 * How far the reader is through the section, as a ring that fills around its percentage.
 * Nothing while the section is still ahead: The first one is marked from the top of the page.
 */
function SectionProgress({ id, nextId }: { id: string; nextId?: string }) {
  const percent = useSectionPercent(id, nextId);

  if (percent === null) return null;

  return (
    <span
      aria-hidden="true"
      data-ring=""
      className="animate-in fade-in absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center duration-300 motion-reduce:animate-none"
    >
      <svg viewBox="0 0 32 32" fill="none" strokeWidth="2" className="absolute inset-0 -rotate-90">
        <circle cx="16" cy="16" r="15" className="stroke-foreground/12" />
        {percent > 0 && (
          <circle
            cx="16"
            cy="16"
            r="15"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={100 - percent}
            strokeLinecap="round"
            className="stroke-emerald-600 transition-[stroke-dashoffset] duration-150 ease-out motion-reduce:transition-none dark:stroke-emerald-400"
          />
        )}
      </svg>
      <span className="text-xs leading-none font-semibold tabular-nums">{percent}</span>
    </span>
  );
}

/**
 * The menu in the 213px side column (SIDEBAR_GRID): a card of links, the section being
 * read lifted into a pill of its own, as a sidebar selection on Apple's platforms, with how far
 * the reader is through it.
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
        <p
          id="side-nav-title"
          className="text-muted-foreground mb-3 px-[calc(--spacing(2)+--spacing(3))] text-xs font-medium"
        >
          {title}
        </p>
      )}
      <ul className="card flex flex-col gap-1 p-2">
        {items.map(({ id, label: text }, index) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? 'location' : undefined}
              className={cn(
                'text-muted-foreground hover:text-foreground active:text-foreground aria-[current=location]:text-foreground hover:bg-foreground/[0.04] active:bg-foreground/10 aria-[current=location]:bg-foreground/[0.07] group/link relative block rounded-xl py-2 pr-8 pl-3 text-sm/6 font-medium text-pretty transition-colors',
                focusRing,
              )}
            >
              {/* A long name fades out toward the ring instead of running into it. */}
              <span className="block group-has-data-ring/link:mask-[linear-gradient(to_right,#000_calc(100%-2.25rem),rgb(0_0_0/0.12)_calc(100%-0.125rem))]">
                {text}
              </span>
              {active === id && <SectionProgress id={id} nextId={items[index + 1]?.id} />}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
