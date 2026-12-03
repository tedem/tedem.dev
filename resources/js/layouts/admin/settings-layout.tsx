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
      <nav aria-label="Settings" className="border-border flex border-b">
        {sidebarNavItems.map((item) => {
          const active = isCurrentOrParentUrl(item.href);

          return (
            <Link
              key={toUrl(item.href)}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                '-mb-px flex items-center border-b-2 px-4 py-2.5 text-sm font-medium transition-colors',
                active
                  ? 'border-brand text-foreground'
                  : 'text-muted-foreground hover:text-foreground border-transparent',
              )}
            >
              {item.title}
            </Link>
          );
        })}
      </nav>

      <div>{children}</div>
    </AdminPage>
  );
}
