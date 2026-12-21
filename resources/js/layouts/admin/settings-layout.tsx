import { Link } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import AdminPage from '@/components/admin/page';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/admin/appearance';
import { edit } from '@/routes/admin/profile';
import { edit as editSecurity } from '@/routes/admin/security';
import type { NavItem } from '@/types';

const sidebarNavItems: NavItem[] = [
  {
    title: 'Profile',
    href: edit(),
    icon: null,
  },
  {
    title: 'Security',
    href: editSecurity(),
    icon: null,
  },
  {
    title: 'Appearance',
    href: editAppearance(),
    icon: null,
  },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
  const { isCurrentOrParentUrl } = useCurrentUrl();

  return (
    <AdminPage as="h2" title="Settings" description="Manage your profile and account settings">
      {/* Tabs like the comment filters, so the admin has one way of switching views. */}
      <nav
        aria-label="Settings"
        className="glass flex w-fit gap-0.5 rounded-full p-1 max-sm:grid max-sm:w-full max-sm:grid-cols-3"
      >
        {sidebarNavItems.map((item) => {
          const active = isCurrentOrParentUrl(item.href);

          return (
            <Link
              key={toUrl(item.href)}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-9 items-center justify-center rounded-full px-4 text-sm font-medium transition-colors',
                active
                  ? 'bg-foreground/10 text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-foreground/5',
              )}
            >
              {item.title}
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col gap-3 md:gap-4">{children}</div>
    </AdminPage>
  );
}
