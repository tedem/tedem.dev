import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import { Badge } from '@/ui/badge';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { cn } from '@/lib/utils';
import { approve, destroy, index, reply, update } from '@/routes/admin/comments';
import type { AdminComment, AdminPagination, CommentFilter } from '@/types';
import { ConfirmDelete } from '@/components/admin/confirm-dialog';
import AdminPage from '@/components/admin/page';
import { HalfWritten } from '@/components/admin/unsaved-changes';
import { useDates } from '@/hooks/use-dates';
import FilterTabs from '@/components/admin/filter-tabs';
import LimitedTextarea from '@/components/admin/limited-textarea';
import Pager from '@/components/admin/pager';
import { Form, Head } from '@inertiajs/react';
import {
  BadgeCheck,
  Check,
  CornerDownRight,
  ExternalLink,
  Mail,
  MessageSquare,
  Pencil,
  Reply,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';

/*
 * Comment moderation. New comments land under "Pending" and appear on the site once
 * approved. Replying from here publishes the reply at once (as the author) and approves
 * the comment being answered. Editing corrects a comment in place (a reader asks for a
 * shorter name, a typo fixed) without changing its date or approval.
 */

type CommentsPageProps = {
  comments: AdminComment[];
  pagination: AdminPagination;
  filter: CommentFilter;
  counts: Record<CommentFilter, number>;
  /** How long a comment or a reply may be, in characters. */
  maxLength: number;
};

const FILTERS: { value: CommentFilter; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'all', label: 'All' },
];

const EMPTY: Record<CommentFilter, string> = {
  pending: 'Nothing waiting for review.',
  approved: 'No approved comments yet.',
  all: 'No comments yet.',
};

function Filters({ filter, counts }: { filter: CommentFilter; counts: CommentsPageProps['counts'] }) {
  return (
    <FilterTabs
      label="Filter comments"
      tabs={FILTERS.map(({ value, label }) => ({
        key: value,
        label,
        count: counts[value],
        href: index({ query: { status: value } }).url,
        active: value === filter,
        urgent: value === 'pending',
      }))}
    />
  );
}

function ReplyForm({ comment, maxLength, onDone }: { comment: AdminComment; maxLength: number; onDone: () => void }) {
  return (
    <Form
      {...reply.form(comment.id)}
      options={{ preserveScroll: true }}
      onSuccess={onDone}
      resetOnSuccess
      className="mt-6 flex flex-col gap-6"
    >
      {({ processing, errors, isDirty }) => (
        <>
          <HalfWritten dirty={isDirty} sending={processing} />
          <label htmlFor={`reply-${comment.id}`} className="sr-only">
            Reply to {comment.name}
          </label>
          <div className="grid gap-2">
            <LimitedTextarea
              id={`reply-${comment.id}`}
              {...fieldError(`reply-${comment.id}`, errors.body)}
              name="body"
              rows={3}
              required
              autoFocus
              maxLength={maxLength}
              placeholder={`Reply to ${comment.name}...`}
              className="min-h-20 resize-y"
            />
            <InputError field={`reply-${comment.id}`} message={errors.body} />
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onDone}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={processing}>
              <Reply data-icon="inline-start" aria-hidden="true" />
              Publish reply
            </Button>
          </div>
        </>
      )}
    </Form>
  );
}

function EditForm({ comment, maxLength, onDone }: { comment: AdminComment; maxLength: number; onDone: () => void }) {
  const id = (field: string) => `comment-${comment.id}-${field}`;

  return (
    <Form
      {...update.form(comment.id)}
      options={{ preserveScroll: true }}
      onSuccess={onDone}
      className="mt-6 flex flex-col gap-6"
    >
      {({ processing, errors, isDirty }) => (
        <>
          <HalfWritten dirty={isDirty} sending={processing} />
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor={id('name')}>Name</Label>
              <Input
                id={id('name')}
                {...fieldError(id('name'), errors.author_name)}
                name="author_name"
                defaultValue={comment.name}
                required
                maxLength={80}
              />
              <InputError field={id('name')} message={errors.author_name} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor={id('email')}>Email</Label>
              <Input
                id={id('email')}
                {...fieldError(id('email'), errors.author_email)}
                name="author_email"
                type="email"
                defaultValue={comment.email}
                required
              />
              <InputError field={id('email')} message={errors.author_email} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor={id('body')}>Comment</Label>
            <LimitedTextarea
              id={id('body')}
              {...fieldError(id('body'), errors.body)}
              name="body"
              rows={4}
              required
              maxLength={maxLength}
              defaultValue={comment.body}
              className="min-h-20 resize-y"
            />
            <InputError field={id('body')} message={errors.body} />
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onDone}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={processing}>
              <Check data-icon="inline-start" aria-hidden="true" />
              Save changes
            </Button>
          </div>
        </>
      )}
    </Form>
  );
}

function CommentCard({ comment, maxLength }: { comment: AdminComment; maxLength: number }) {
  const [mode, setMode] = useState<'view' | 'reply' | 'edit'>('view');
  const pending = comment.approvedAt === null;
  const isReply = comment.parent !== null;
  const { formatMoment } = useDates();

  return (
    <li className={cn('card p-gutter relative overflow-hidden', pending && 'ring-brand/40 ring-1')}>
      {/* A pending comment carries a bar in the brand color on its leading edge. */}
      {pending && <span aria-hidden="true" className="bg-brand absolute inset-y-0 left-0 w-1" />}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <span dir="auto" className="min-w-0 font-medium wrap-anywhere">
              {comment.name}
            </span>
            {comment.isOwner && (
              <Badge variant="outline">
                <BadgeCheck aria-hidden="true" />
                You
              </Badge>
            )}
            <Badge variant={pending ? 'default' : 'outline'}>{pending ? 'Pending' : 'Approved'}</Badge>
          </p>
          <a
            href={`mailto:${comment.email}`}
            className="text-muted-foreground hover:text-foreground mt-1 inline-flex items-center gap-1.5 text-xs wrap-anywhere"
          >
            <Mail className="size-3 shrink-0" aria-hidden="true" />
            {comment.email}
          </a>
        </div>

        <div className="text-muted-foreground text-right text-xs">
          <time dateTime={comment.createdAt} className="tabular-nums">
            {formatMoment(comment.createdAt)}
          </time>
          <a
            href={comment.post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground mt-1 flex items-center justify-end gap-1.5"
          >
            {comment.post.title}
            {!comment.post.isPublished && ' (not on the site)'}
            <ExternalLink className="size-3" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      </div>

      {comment.parent && (
        <p className="text-muted-foreground bg-muted/60 mt-4 flex gap-1.5 rounded-lg px-4 py-3 text-xs leading-5">
          <CornerDownRight className="mt-1 size-3 shrink-0" aria-hidden="true" />
          <span>
            Reply to <span className="text-foreground font-medium">{comment.parent.name}</span>: "
            {comment.parent.excerpt}"
          </span>
        </p>
      )}

      {mode === 'edit' ? (
        <EditForm comment={comment} maxLength={maxLength} onDone={() => setMode('view')} />
      ) : (
        <p dir="auto" className="mt-4 text-sm leading-6 break-words whitespace-pre-line">
          {comment.body}
        </p>
      )}

      {mode === 'reply' && <ReplyForm comment={comment} maxLength={maxLength} onDone={() => setMode('view')} />}

      {mode === 'view' && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {pending && (
            <Form {...approve.form(comment.id)} options={{ preserveScroll: true }}>
              {({ processing }) => (
                <Button type="submit" size="sm" disabled={processing}>
                  <Check data-icon="inline-start" aria-hidden="true" />
                  Approve
                </Button>
              )}
            </Form>
          )}

          <Button type="button" variant="outline" size="sm" onClick={() => setMode('reply')}>
            <Reply data-icon="inline-start" aria-hidden="true" />
            {pending ? 'Approve & reply' : 'Reply'}
          </Button>

          <Button type="button" variant="ghost" size="sm" onClick={() => setMode('edit')}>
            <Pencil data-icon="inline-start" aria-hidden="true" />
            Edit
          </Button>

          <ConfirmDelete
            action={destroy(comment.id)}
            title={`Delete the ${isReply ? 'reply' : 'comment'} by ${comment.name}?`}
            description={
              <>
                <p className="text-foreground line-clamp-3">"{comment.body}"</p>
                <p>
                  {isReply ? 'The reply is' : 'The comment and any replies to it are'} deleted for good. This can't be
                  undone.
                </p>
              </>
            }
            confirmLabel={isReply ? 'Delete reply' : 'Delete comment'}
            trigger={
              <Button type="button" variant="ghost" size="sm" className="text-destructive ml-auto">
                <Trash2 data-icon="inline-start" aria-hidden="true" />
                Delete
              </Button>
            }
          />
        </div>
      )}
    </li>
  );
}

export default function CommentsIndex({ comments, pagination, filter, counts, maxLength }: CommentsPageProps) {
  return (
    <>
      <Head title="Comments" />

      <AdminPage title="Comments" description="Readers' comments appear on the site after you approve them.">
        <div>
          <Filters filter={filter} counts={counts} />

          {comments.length === 0 ? (
            <div className="border-border text-muted-foreground p-gutter flex flex-col items-center gap-2 rounded-2xl border border-dashed text-center text-sm md:p-8">
              <MessageSquare className="size-4" aria-hidden="true" />
              {EMPTY[filter]}
            </div>
          ) : (
            <>
              <ul className="flex flex-col gap-3 md:gap-4">
                {comments.map((comment) => (
                  <CommentCard key={comment.id} comment={comment} maxLength={maxLength} />
                ))}
              </ul>
              <Pager pagination={pagination} label="Comment pages" />
            </>
          )}
        </div>
      </AdminPage>
    </>
  );
}

CommentsIndex.layout = {
  breadcrumbs: [{ title: 'Comments', href: index() }],
};
