import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { SidebarProvider } from '@/ui/sidebar';
import type { AdminVariant } from '@/types';

type Props = {
  children: ReactNode;
  variant?: AdminVariant;
};

export function AdminShell({ children, variant = 'sidebar' }: Props) {
  const isOpen = usePage().props.sidebarOpen;

  if (variant === 'header') {
    return (
      <div className="admin-root [&_[data-slot=button][data-variant=outline]]:glass flex min-h-screen w-full flex-col [&_[data-slot=button]]:rounded-full">
        {children}
      </div>
    );
  }

  // `admin-root` takes the site's Liquid Glass tokens (app.css): capsule buttons, glass outlines.
  return (
    <SidebarProvider
      defaultOpen={isOpen}
      className="admin-root [&_[data-slot=button][data-variant=outline]]:glass [&_[data-slot=button]]:rounded-full"
    >
      {children}
    </SidebarProvider>
  );
}
