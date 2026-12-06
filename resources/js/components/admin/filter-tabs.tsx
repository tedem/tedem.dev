import { Badge } from '@/components/ui/badge';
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
 * reached with Back. `aside` sits at the right end of the bar (a second filter). On phones
 * the tabs share the width equally, each count under its label, so none is cut off.
 */
export default function FilterTabs({ label, tabs, aside }: { label: string; tabs: FilterTab[]; aside?: ReactNode }) {
  return (
    <div className="border-border mb-6 flex flex-wrap items-end justify-between gap-x-6 border-b">
      <nav aria-label={label} className="flex max-sm:grid max-sm:w-full max-sm:auto-cols-fr max-sm:grid-flow-col">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            preserveScroll
            aria-current={tab.active ? 'page' : undefined}
            className={cn(
              '-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors max-sm:flex-col max-sm:gap-1 max-sm:px-1 max-sm:py-2',
              tab.active
                ? 'border-brand text-foreground font-medium'
                : 'text-muted-foreground hover:text-foreground border-transparent',
            )}
          >
            {tab.label}
            <Badge variant={tab.urgent && tab.count > 0 ? 'default' : 'secondary'} className="min-w-5 tabular-nums">
              {tab.count}
            </Badge>
          </Link>
        ))}
      </nav>
      {aside}
    </div>
  );
}
