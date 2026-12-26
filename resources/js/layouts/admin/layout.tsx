import { HalfWrittenGuard } from '@/components/admin/unsaved-changes';
import { toast, Toaster } from '@/ui/toast';
import { useConnectionErrors } from '@/hooks/use-connection-errors';
import { useDocumentLanguage } from '@/hooks/use-document-language';
import { useFocusRefusedField } from '@/hooks/use-focus-refused-field';
import { useFlashToast } from '@/hooks/use-flash-toast';
import { useFreshPages } from '@/hooks/use-fresh-pages';
import AdminLayoutTemplate from '@/layouts/admin/sidebar-layout';
import type { BreadcrumbItem } from '@/types';

export default function AdminLayout({
  breadcrumbs = [],
  children,
}: {
  breadcrumbs?: BreadcrumbItem[];
  children: React.ReactNode;
}) {
  // Shows the toasts controllers send with Inertia::flash('toast', ...), for example "Profile updated."
  // Only admin pages have them, so the Toaster lives here and stays out of the site's bundle.
  // The layout persists across admin pages, so the listener is registered once.
  useFlashToast();
  useConnectionErrors(toast.error);
  useFreshPages();
  useFocusRefusedField();
  useDocumentLanguage('en');

  return (
    <>
      <AdminLayoutTemplate breadcrumbs={breadcrumbs}>{children}</AdminLayoutTemplate>
      <HalfWrittenGuard />
      <Toaster />
    </>
  );
}
