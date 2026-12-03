import { Breadcrumbs } from '@/components/admin/breadcrumbs';
import { Button } from '@/components/ui/button';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { home } from '@/routes';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';
import { ArrowUpRight } from 'lucide-react';

/**
 * The bar above every admin page: the sidebar toggle and where you are on the left, and a
 * way to the public site on the right, where it is easy to reach. The site opens in a new
 * tab, so the admin stays open.
 */
export function AdminSidebarHeader({ breadcrumbs = [] }: { breadcrumbs?: BreadcrumbItemType[] }) {
  return (
    <header className="border-border bg-background/85 sticky top-0 z-10 flex h-16 shrink-0 items-center gap-2 border-b px-6 backdrop-blur-xl transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 lg:px-8">
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger className="-ml-1" />
        <Breadcrumbs breadcrumbs={breadcrumbs} />
      </div>

      <Button variant="outline" size="sm" className="ml-auto" asChild>
        <a href={home().url} target="_blank" rel="noopener noreferrer">
          View site
          <ArrowUpRight aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </Button>
    </header>
  );
}
