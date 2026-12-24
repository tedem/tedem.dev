import AdminPage from '@/components/admin/page';
import PostForm from '@/components/admin/post-form';
import { create, index } from '@/routes/admin/posts';
import { Head } from '@inertiajs/react';

export default function CreatePost() {
  return (
    <>
      <Head title="New post" />

      <AdminPage title="New post" description="Write in Markdown; publish now or later, or keep it as a draft.">
        <PostForm />
      </AdminPage>
    </>
  );
}

CreatePost.layout = {
  breadcrumbs: [
    { title: 'Posts', href: index() },
    { title: 'New post', href: create() },
  ],
};
