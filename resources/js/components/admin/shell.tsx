import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { SidebarProvider } from '@/ui/sidebar';

export function AdminShell({ children }: { children: ReactNode }) {
  const isOpen = usePage().props.sidebarOpen;

  // `admin-root` takes the site's Liquid Glass tokens (app.css) and glass outline buttons.
  return (
    <SidebarProvider defaultOpen={isOpen} className="admin-root [&_[data-slot=button][data-variant=outline]]:glass">
      {children}
    </SidebarProvider>
  );
}
