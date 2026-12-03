import AdminPage from '@/components/admin/page';
import InputError from '@/components/shared/form/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { destroy, index, store } from '@/routes/admin/statuses';
import type { AdminStatus } from '@/types';
import { Form, Head } from '@inertiajs/react';
import { Send, Trash2 } from 'lucide-react';
import { useState } from 'react';

/*
 * Statuses: a line or two that the home page shows like a story for a day. Posting puts it
 * up at once; deleting takes it down early. Expired ones stay here for the record.
 */

type StatusesPageProps = {
  statuses: AdminStatus[];
  maxLength: number;
  lifetimeHours: number;
};

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/** "5 h left" / "40 min left" until a status leaves the site. */
function timeLeft(expiresAt: string) {
  const minutes = Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 60_000));
  return minutes >= 60 ? `${Math.floor(minutes / 60)} h left` : `${minutes} min left`;
}

function Composer({ maxLength, lifetimeHours }: { maxLength: number; lifetimeHours: number }) {
  const [body, setBody] = useState('');
  const left = maxLength - body.length;

  return (
    <Form
      {...store.form()}
      resetOnSuccess
      onSuccess={() => setBody('')}
      options={{ preserveScroll: true }}
      className="border-border flex max-w-2xl flex-col gap-3 border p-5"
    >
      {({ processing, errors }) => (
        <>
          <Label htmlFor="status-body">New status</Label>
          <Textarea
            id="status-body"
            name="body"
            rows={3}
            maxLength={maxLength}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="What are you working on?"
            className="resize-none text-base"
          />
          <InputError message={errors.body} />
          <div className="flex items-center justify-between gap-4">
            <p className="text-muted-foreground text-xs">
              Shown on the home page for {lifetimeHours} hours.{' '}
              <span className={cn('tabular-nums', left < 20 && 'text-foreground font-medium')}>{left}</span> characters
              left.
            </p>
            <Button type="submit" disabled={processing || body.trim().length < 2}>
              <Send aria-hidden="true" />
              Post
            </Button>
          </div>
        </>
      )}
    </Form>
  );
}

export default function StatusesIndex({ statuses, maxLength, lifetimeHours }: StatusesPageProps) {
  return (
    <>
      <Head title="Statuses" />

      <AdminPage title="Statuses" description="Short updates that play like a story on the home page for a day.">
        <Composer maxLength={maxLength} lifetimeHours={lifetimeHours} />

        {statuses.length === 0 ? (
          <div className="border-border text-muted-foreground max-w-2xl border border-dashed p-10 text-center text-sm">
            No statuses yet.
          </div>
        ) : (
          <ul className="border-border max-w-2xl divide-y border">
            {statuses.map((status) => (
              <li key={status.id} className={cn('flex items-start gap-4 p-5', !status.isActive && 'opacity-60')}>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.9375rem]/6 break-words whitespace-pre-line">{status.body}</p>
                  <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-2 text-xs">
                    {status.isActive ? (
                      <Badge>{timeLeft(status.expiresAt)}</Badge>
                    ) : (
                      <Badge variant="secondary">Expired</Badge>
                    )}
                    {status.createdAt && (
                      <time dateTime={status.createdAt} className="tabular-nums">
                        {DATE_FORMAT.format(new Date(status.createdAt))}
                      </time>
                    )}
                  </div>
                </div>

                <Form
                  {...destroy.form(status.id)}
                  options={{ preserveScroll: true }}
                  onBefore={() => window.confirm('Delete this status? It leaves the home page at once.')}
                >
                  {({ processing }) => (
                    <Button
                      type="submit"
                      variant="ghost"
                      size="icon-sm"
                      disabled={processing}
                      aria-label="Delete status"
                      title="Delete"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  )}
                </Form>
              </li>
            ))}
          </ul>
        )}
      </AdminPage>
    </>
  );
}

StatusesIndex.layout = {
  breadcrumbs: [{ title: 'Statuses', href: index() }],
};
