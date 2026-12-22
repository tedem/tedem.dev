import { Badge } from '@/ui/badge';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

export type FilterTab = {
  key: string;
  label: string;
  count: number;
  href: string;
  active: boolean;
  /** Draws the count in the strong style, for something waiting on you (pending comments). */
  urgent?: boolean;
};

/**
 * The tabs over an admin list, one per filter, each with how many items it holds. They are
 * links (the filter lives in the URL), so a filtered list can be reloaded, shared and
 * reached with Back. `aside` sits at the right end of the bar (a second filter). They sit
 * on a glass capsule, the current one filled; on phones they share its width equally,
 * each count under its label, so none is cut off. With very large text there they take two rows.
 */
export default function FilterTabs({ label, tabs, aside }: { label: string; tabs: FilterTab[]; aside?: ReactNode }) {
  return (
    <div className="@container mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <nav
        aria-label={label}
        className="glass flex gap-0.5 rounded-full p-1 max-sm:grid max-sm:w-full max-sm:auto-cols-fr max-sm:grid-flow-col max-sm:rounded-[1.375rem] @max-[16rem]:grid-flow-row @max-[16rem]:grid-cols-2"
      >
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            preserveScroll
            aria-current={tab.active ? 'page' : undefined}
            className={cn(
              'flex h-9 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium transition-colors max-sm:h-auto max-sm:flex-col max-sm:gap-1 max-sm:rounded-[1.125rem] max-sm:px-1 max-sm:py-2 lg:px-4',
              tab.active
                ? 'bg-foreground/10 text-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-foreground/5',
            )}
          >
            {tab.label}
            <Badge
              variant={tab.urgent && tab.count > 0 ? 'default' : 'secondary'}
              className="min-w-5 rounded-full tabular-nums"
            >
              {tab.count}
            </Badge>
          </Link>
        ))}
      </nav>
      {aside}
    </div>
  );
}
