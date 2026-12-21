import PostController from '@/actions/App/Http/Controllers/Admin/PostController';
import AdminPage from '@/components/admin/page';
import PostForm from '@/components/admin/post-form';
import { Button } from '@/ui/button';
import { index } from '@/routes/admin/posts';
import type { EditablePost } from '@/types';
import { Form, Head } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';

export default function EditPost({ post }: { post: EditablePost }) {
  return (
    <>
      <Head title={`Edit: ${post.title}`} />

      <AdminPage title="Edit post" description={post.title}>
        {/* Keyed by id, so switching posts starts from that post's values. */}
        <PostForm key={post.id} post={post} />

        <Form
          {...PostController.destroy.form(post.id)}
          onBefore={() => window.confirm(`Delete "${post.title}"? This cannot be undone.`)}
          className="border-destructive/25 bg-destructive/[0.03] mt-2 flex items-center justify-between gap-4 rounded-3xl border p-5"
        >
          {({ processing }) => (
            <>
              <p className="text-muted-foreground text-sm">Deleting removes the post from the site for good.</p>
              <Button type="submit" variant="destructive" disabled={processing}>
                <Trash2 aria-hidden="true" />
                Delete post
              </Button>
            </>
          )}
        </Form>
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
