import { Link, usePage } from '@inertiajs/react';
import { CircleDashed, FileText, LayoutGrid, MessageSquare } from 'lucide-react';
import AppLogo from '@/components/admin/logo';
import { NavMain } from '@/components/admin/nav-main';
import { NavUser } from '@/components/admin/nav-user';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes/admin';
import { index as commentsIndex } from '@/routes/admin/comments';
import { index as postsIndex } from '@/routes/admin/posts';
import { index as statusesIndex } from '@/routes/admin/statuses';
import type { NavItem } from '@/types';

const dashboardItem: NavItem = { title: 'Dashboard', href: dashboard(), icon: LayoutGrid };

// Only admins see it; the routes are behind the same `manage-posts` gate.
const postsItem: NavItem = { title: 'Posts', href: postsIndex(), icon: FileText, matchPrefix: true };
const statusesItem: NavItem = { title: 'Statuses', href: statusesIndex(), icon: CircleDashed };

export function AdminSidebar() {
  const { auth, pendingComments } = usePage().props;

  const commentsItem: NavItem = {
    title: 'Comments',
    href: commentsIndex(),
    icon: MessageSquare,
    matchPrefix: true,
    badge: { count: pendingComments ?? 0, label: 'pending' },
  };

  const mainNavItems = auth.user.is_admin ? [dashboardItem, postsItem, statusesItem, commentsItem] : [dashboardItem];

  return (
    <Sidebar collapsible="icon" variant="sidebar">
      {/* Same height and rule as the page header next to it, so the two read as one bar. */}
      <SidebarHeader className="border-sidebar-border h-16 justify-center border-b group-data-[collapsible=icon]:h-12">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href={dashboard()} prefetch>
                <AppLogo />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="pt-3">
        <NavMain items={mainNavItems} />
      </SidebarContent>

      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
