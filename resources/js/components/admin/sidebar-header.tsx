import { Breadcrumbs } from '@/components/admin/breadcrumbs';
import { Button } from '@/ui/button';
import { SidebarTrigger } from '@/ui/sidebar';
import { home } from '@/routes';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';
import { ArrowUpRight } from 'lucide-react';

/**
 * The bar above every admin page, a glass capsule floating over the content: the sidebar
 * toggle and where you are on the left, and a way to the public site on the right, where it is easy to reach. The site opens in a new
 * tab, so the admin stays open.
 */
export function AdminSidebarHeader({ breadcrumbs = [] }: { breadcrumbs?: BreadcrumbItemType[] }) {
  return (
    <header className="@container pointer-events-none sticky top-0 z-10 shrink-0 px-2 pt-2 md:pr-2 md:pl-0">
      <div className="glass pointer-events-auto flex h-12 items-center gap-2 rounded-full px-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <SidebarTrigger />
          <Breadcrumbs breadcrumbs={breadcrumbs} />
        </div>

        <Button variant="outline" size="sm" className="@max-xs:size-8 @max-xs:px-0!" asChild>
          <a href={home().url} target="_blank" rel="noopener noreferrer">
            <span className="@max-xs:sr-only">View site</span>
            <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </Button>
      </div>
    </header>
  );
}
