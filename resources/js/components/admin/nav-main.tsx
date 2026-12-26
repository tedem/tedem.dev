import { Link } from '@inertiajs/react';
import { SidebarGroup, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem } from '@/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { NavItem } from '@/types';

export function NavMain({ items }: { items: NavItem[] }) {
  const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();

  return (
    <SidebarGroup className="px-2 py-0">
      <nav aria-label="Main">
        <SidebarMenu>
          {items.map((item) => {
            const badge = item.badge && item.badge.count > 0 ? item.badge : null;
            const active = item.matchPrefix ? isCurrentOrParentUrl(item.href) : isCurrentUrl(item.href);

            return (
              <SidebarMenuItem key={item.title}>
                {/* The current item sits on a filled box, its corners set by the panel around it. */}
                <SidebarMenuButton
                  asChild
                  className="text-muted-foreground data-active:text-foreground font-medium"
                  isActive={active}
                  // The badge is hidden in the collapsed (icon) sidebar, so the tooltip carries the count.
                  tooltip={{ children: badge ? `${item.title} (${badge.count} ${badge.label})` : item.title }}
                >
                  <Link href={item.href} prefetch aria-current={active ? 'page' : undefined}>
                    {item.icon && <item.icon />}
                    <span>{item.title}</span>
                    {badge && <span className="sr-only">{`(${badge.count} ${badge.label})`}</span>}
                  </Link>
                </SidebarMenuButton>
                {badge && (
                  <SidebarMenuBadge aria-hidden="true" className="bg-sidebar-accent">
                    {badge.count > 99 ? '99+' : badge.count}
                  </SidebarMenuBadge>
                )}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </nav>
    </SidebarGroup>
  );
}
