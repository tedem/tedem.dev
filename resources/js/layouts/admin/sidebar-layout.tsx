import ErrorBoundary from '@/components/shared/error-boundary';
import { usePage } from '@inertiajs/react';
import { AdminContent } from '@/components/admin/content';
import { AdminShell } from '@/components/admin/shell';
import { AdminSidebar } from '@/components/admin/sidebar';
import { AdminSidebarHeader } from '@/components/admin/sidebar-header';
import type { AdminLayoutProps } from '@/types';

export default function AdminSidebarLayout({ children, breadcrumbs = [] }: AdminLayoutProps) {
  return (
    <AdminShell variant="sidebar">
      <AdminSidebar />
      <AdminContent variant="sidebar" className="min-w-0 overflow-x-clip">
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
      </AdminContent>
    </AdminShell>
  );
}
