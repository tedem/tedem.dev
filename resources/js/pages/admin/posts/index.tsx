import AdminPage from '@/components/admin/page';
import PostStatusBadge from '@/components/admin/post-status-badge';
import { Button } from '@/components/ui/button';
import { create, edit, index } from '@/routes/admin/posts';
import { LOCALES } from '@/i18n';
import type { AdminPostRow } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const formatDate = (iso: string | null) => (iso ? DATE_FORMAT.format(new Date(iso)) : '—');

export default function PostsIndex({ posts }: { posts: AdminPostRow[] }) {
  return (
    <>
      <Head title="Posts" />

      <AdminPage
        title="Posts"
        description="Write in Markdown; publish now, later or keep as a draft."
        actions={
          <Button asChild>
            <Link href={create()}>
              <Plus aria-hidden="true" />
              New post
            </Link>
          </Button>
        }
      >
        {posts.length === 0 ? (
          <div className="border-border text-muted-foreground border border-dashed p-10 text-center text-sm">
            No posts yet.
          </div>
        ) : (
          <div className="border-border border">
            <Table>
              <TableHeader className="bg-card">
                <TableRow>
                  <TableHead className="px-4">Title</TableHead>
                  <TableHead className="px-4">Language</TableHead>
                  <TableHead className="px-4">Status</TableHead>
                  <TableHead className="px-4">Publish date</TableHead>
                  <TableHead className="px-4">Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {posts.map((post) => (
                  <TableRow key={post.id}>
                    <TableCell className="px-4 py-3">
                      <Link href={edit(post.id)} className="link-slide font-medium">
                        {post.title}
                      </Link>
                      <div className="text-muted-foreground font-mono text-xs">{post.path}</div>
                    </TableCell>
                    <TableCell className="text-muted-foreground px-4 py-3">{LOCALES[post.locale].label}</TableCell>
                    <TableCell className="px-4 py-3">
                      <PostStatusBadge status={post.status} />
                    </TableCell>
                    <TableCell className="text-muted-foreground px-4 py-3 tabular-nums">
                      {formatDate(post.publishedAt)}
                    </TableCell>
                    <TableCell className="text-muted-foreground px-4 py-3 tabular-nums">
                      {formatDate(post.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </AdminPage>
    </>
  );
}

PostsIndex.layout = {
  breadcrumbs: [{ title: 'Posts', href: index() }],
};
