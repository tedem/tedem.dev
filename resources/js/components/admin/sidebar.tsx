import { Link, router, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { CircleDashed, FileText, LayoutGrid, MessageCircleQuestion, MessageSquare, Route } from 'lucide-react';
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
  useSidebar,
} from '@/ui/sidebar';
import { dashboard } from '@/routes/admin';
import { index as commentsIndex } from '@/routes/admin/comments';
import { index as postsIndex } from '@/routes/admin/posts';
import { index as questionsIndex } from '@/routes/admin/questions';
import { index as statusesIndex } from '@/routes/admin/statuses';
import { index as workshopIndex } from '@/routes/admin/workshop';
import type { NavItem } from '@/types';

const dashboardItem: NavItem = { title: 'Dashboard', href: dashboard(), icon: LayoutGrid };

// Only admins see it; the routes are behind the same `manage-posts` gate.
const postsItem: NavItem = { title: 'Posts', href: postsIndex(), icon: FileText, matchPrefix: true };
const statusesItem: NavItem = { title: 'Statuses', href: statusesIndex(), icon: CircleDashed };
const workshopItem: NavItem = { title: 'Workshop', href: workshopIndex(), icon: Route };

export function AdminSidebar() {
  const { auth, pendingComments, pendingQuestions } = usePage().props;
  const { setOpenMobile } = useSidebar();

  // On a phone the menu lies over the page: It makes room for the one that was picked.
  // Picking the page that's already there is no navigation, only a success.
  useEffect(() => {
    const removers = [
      router.on('navigate', () => setOpenMobile(false)),
      router.on('success', () => setOpenMobile(false)),
    ];

    return () => removers.forEach((remove) => remove());
  }, [setOpenMobile]);

  const commentsItem: NavItem = {
    title: 'Comments',
    href: commentsIndex(),
    icon: MessageSquare,
    matchPrefix: true,
    badge: { count: pendingComments ?? 0, label: 'pending' },
  };

  const questionsItem: NavItem = {
    title: 'Questions',
    href: questionsIndex(),
    icon: MessageCircleQuestion,
    matchPrefix: true,
    badge: { count: pendingQuestions ?? 0, label: 'pending' },
  };

  const mainNavItems = auth.user.is_admin
    ? [dashboardItem, postsItem, statusesItem, commentsItem, questionsItem, workshopItem]
    : [dashboardItem];

  return (
    <Sidebar collapsible="icon" variant="floating">
      {/* A floating panel on the canvas, as a sidebar is in Liquid Glass. */}
      <SidebarHeader className="px-3 pb-0 group-data-[collapsible=icon]:px-2">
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

      <SidebarContent className="pt-2">
        <NavMain items={mainNavItems} />
      </SidebarContent>

      <SidebarFooter className="px-3 group-data-[collapsible=icon]:px-2">
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
