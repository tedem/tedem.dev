import PostController from '@/actions/App/Http/Controllers/Admin/PostController';
import { ConfirmDelete } from '@/components/admin/confirm-dialog';
import AdminPage from '@/components/admin/page';
import PostForm from '@/components/admin/post-form';
import { Button } from '@/ui/button';
import { index } from '@/routes/admin/posts';
import { dropDraft } from '@/lib/post-draft';
import type { EditablePost } from '@/types';
import { Head } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';

export default function EditPost({ post }: { post: EditablePost }) {
  return (
    <>
      <Head title={`Edit: ${post.title}`} />

      <AdminPage title="Edit post" description={post.title}>
        {/* Keyed by id, so switching posts starts from that post's values. */}
        <PostForm key={post.id} post={post} />

        <div className="border-destructive/25 bg-destructive/[0.03] p-gutter flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-2xl border">
          <p className="text-muted-foreground text-sm">Deleting removes the post from the site for good.</p>
          <ConfirmDelete
            action={PostController.destroy(post.id)}
            title={`Delete "${post.title}"?`}
            description="The post, its comments, and its read counts are deleted for good, and its address stops working. This can't be undone."
            confirmLabel="Delete post"
            // Unsaved changes to it have nowhere to go anymore.
            onDeleted={() => dropDraft(post.id)}
            trigger={
              <Button type="button" variant="destructive">
                <Trash2 data-icon="inline-start" aria-hidden="true" />
                Delete post
              </Button>
            }
          />
        </div>
      </AdminPage>
    </>
  );
}

EditPost.layout = (props: { post: EditablePost }) => ({
  breadcrumbs: [
    { title: 'Posts', href: index() },
    { title: props.post.title, href: PostController.edit(props.post.id) },
  ],
});
