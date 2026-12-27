import ErrorBoundary from '@/components/shared/error-boundary';
import { usePage } from '@inertiajs/react';
import { AdminShell } from '@/components/admin/shell';
import { AdminSidebar } from '@/components/admin/sidebar';
import { AdminSidebarHeader } from '@/components/admin/sidebar-header';
import type { AdminLayoutProps } from '@/types';
import { SidebarInset } from '@/ui/sidebar';

export default function AdminSidebarLayout({ children, breadcrumbs = [] }: AdminLayoutProps) {
  return (
    <AdminShell>
      <AdminSidebar />
      <SidebarInset className="min-w-0 overflow-x-clip">
        <AdminSidebarHeader breadcrumbs={breadcrumbs} />
        <ErrorBoundary
          resetKey={usePage().url}
          fallback={
            <div className="p-6">
              <h1 className="text-xl font-semibold">Something went wrong</h1>
              <p className="text-muted-foreground mt-2 text-sm">This page couldn't be shown. Reload it to try again.</p>
            </div>
          }
        >
          {children}
        </ErrorBoundary>
      </SidebarInset>
    </AdminShell>
  );
}
