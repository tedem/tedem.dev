import { ConfirmDelete } from '@/components/admin/confirm-dialog';
import AdminPage from '@/components/admin/page';
import Pager from '@/components/admin/pager';
import { HalfWritten } from '@/components/admin/unsaved-changes';
import LinkedText from '@/components/shared/linked-text';
import { useDates } from '@/hooks/use-dates';
import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import { Badge } from '@/ui/badge';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { Textarea } from '@/ui/textarea';
import { cn } from '@/lib/utils';
import { destroy as clearCurrentWork, update as updateCurrentWork } from '@/routes/admin/current-work';
import { destroy, index, store } from '@/routes/admin/statuses';
import type { AdminCurrentWork, AdminPagination, AdminStatus } from '@/types';
import { Form, Head } from '@inertiajs/react';
import { Eraser, Save, Send, Trash2 } from 'lucide-react';
import { useEffect, useEffectEvent, useState } from 'react';

/*
 * Statuses: a line or two that every page of the site shows like a story for a day, from the ring
 * around its logo. Posting puts it up at once; deleting takes it down early. Expired ones stay
 * here for the record.
 */

type StatusesPageProps = {
  statuses: AdminStatus[];
  pagination: AdminPagination;
  maxLength: number;
  lifetimeHours: number;
  currentWork: AdminCurrentWork | null;
  currentWorkLimits: { title: number; description: number };
};

/** "5 h left" / "40 min left" until a status leaves the site. */
function timeLeft(expiresAt: string) {
  const minutes = Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 60_000));
  return minutes >= 60 ? `${Math.floor(minutes / 60)} h left` : `${minutes} min left`;
}

/**
 * "Now": what I'm working on, shown on the welcome pages (tedem.dev/x and the rest) until
 * it's changed or cleared. Saving replaces it.
 */
function CurrentWorkForm({
  currentWork,
  limits,
}: {
  currentWork: AdminCurrentWork | null;
  limits: { title: number; description: number };
}) {
  // Counts this page's own saves and clearings: Each starts the form over with what is saved. A
  // change from somewhere else doesn't, or it would take along what is being written here.
  const [round, setRound] = useState(0);
  const { formatMoment } = useDates();

  return (
    <section className="card p-gutter flex max-w-2xl flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">Now</h2>
          <p className="text-muted-foreground text-xs">
            What you're working on, on the welcome pages until you change it.
            {currentWork?.updatedAt && (
              <>
                {' '}
                Updated{' '}
                <time dateTime={currentWork.updatedAt} className="tabular-nums">
                  {formatMoment(currentWork.updatedAt)}
                </time>
                .
              </>
            )}
          </p>
        </div>
        {currentWork && (
          <ConfirmDelete
            action={clearCurrentWork()}
            title={`Clear "${currentWork.title}"?`}
            description="The card leaves the welcome pages at once, and its texts are deleted for good. This can't be undone."
            confirmLabel="Clear Now"
            onDeleted={() => setRound((count) => count + 1)}
            trigger={
              <Button type="button" variant="ghost" size="sm">
                <Eraser data-icon="inline-start" aria-hidden="true" />
                Clear
              </Button>
            }
          />
        )}
      </div>

      <CurrentWorkFields
        key={round}
        currentWork={currentWork}
        limits={limits}
        onSaved={() => setRound((count) => count + 1)}
      />
    </section>
  );
}

/** Inside a form nobody has written in: When what it was opened with is no longer the newest, it starts over. */
function StartOver({ stale, onStale }: { stale: boolean; onStale: () => void }) {
  const startOver = useEffectEvent(onStale);

  useEffect(() => {
    if (stale) startOver();
  }, [stale]);

  return null;
}

function CurrentWorkFields({
  currentWork: current,
  limits,
  onSaved,
}: {
  currentWork: AdminCurrentWork | null;
  limits: { title: number; description: number };
  onSaved: () => void;
}) {
  // As it was when the form opened: The server refuses a save over a newer one.
  const [currentWork] = useState(current);

  return (
    <Form
      {...updateCurrentWork.form()}
      options={{ preserveScroll: true }}
      onSuccess={onSaved}
      className="flex flex-col gap-6"
    >
      {({ processing, errors, isDirty }) => (
        <>
          <HalfWritten dirty={isDirty} sending={processing} />
          <StartOver stale={!isDirty && !processing && current?.version !== currentWork?.version} onStale={onSaved} />
          {/* "none" is EditVersion::NONE. */}
          <input type="hidden" name="version" value={currentWork?.version ?? 'none'} />
          {/* Refused once for a newer version, a second try replaces it. */}
          {errors.version && <input type="hidden" name="overwrite" value="1" />}
          <div className="grid gap-2">
            <Label htmlFor="now-title">Project</Label>
            <Input
              id="now-title"
              {...fieldError('now-title', errors.title)}
              name="title"
              required
              maxLength={limits.title}
              defaultValue={currentWork?.title ?? ''}
              placeholder="talep.app"
            />
            <InputError field="now-title" message={errors.title} />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="now-description-tr">Description (Turkish)</Label>
              <Textarea
                id="now-description-tr"
                {...fieldError('now-description-tr', errors.description_tr)}
                name="description_tr"
                rows={2}
                maxLength={limits.description}
                defaultValue={currentWork?.descriptionTr ?? ''}
                className="resize-none"
              />
              <InputError field="now-description-tr" message={errors.description_tr} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="now-description-en">Description (English)</Label>
              <Textarea
                id="now-description-en"
                {...fieldError('now-description-en', errors.description_en)}
                name="description_en"
                rows={2}
                maxLength={limits.description}
                defaultValue={currentWork?.descriptionEn ?? ''}
                className="resize-none"
              />
              <InputError field="now-description-en" message={errors.description_en} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="now-url">Link (optional)</Label>
            <Input
              id="now-url"
              {...fieldError('now-url', errors.url)}
              name="url"
              type="url"
              defaultValue={currentWork?.url ?? ''}
              placeholder="https://"
            />
            <InputError field="now-url" message={errors.url} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <p className="text-muted-foreground text-xs">One description fills in for the other when it's empty.</p>
            <Button type="submit" disabled={processing}>
              <Save data-icon="inline-start" aria-hidden="true" />
              {errors.version ? 'Replace the newer version' : 'Save'}
            </Button>
          </div>
          <InputError role="alert" message={errors.version} />
        </>
      )}
    </Form>
  );
}

function Composer({ maxLength, lifetimeHours }: { maxLength: number; lifetimeHours: number }) {
  const [body, setBody] = useState('');
  const [english, setEnglish] = useState('');
  // Of the one that has fewer: The other fits then too.
  const left = maxLength - Math.max(body.length, english.length);

  return (
    <Form
      {...store.form()}
      resetOnSuccess
      onSuccess={() => {
        setBody('');
        setEnglish('');
      }}
      options={{ preserveScroll: true }}
      className="card p-gutter flex max-w-2xl flex-col gap-6"
    >
      {({ processing, errors }) => (
        <>
          <HalfWritten dirty={(body + english).trim() !== ''} sending={processing} />
          <div className="grid gap-2">
            <Label htmlFor="status-body">New status</Label>
            <Textarea
              id="status-body"
              {...fieldError('status-body', errors.body)}
              name="body"
              lang="tr"
              rows={3}
              maxLength={maxLength}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="What are you working on?"
              className="resize-none text-base"
            />
            <InputError field="status-body" message={errors.body} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="status-body-en">In English (optional)</Label>
            <Textarea
              id="status-body-en"
              {...fieldError('status-body-en', errors.body_en)}
              name="body_en"
              lang="en"
              rows={3}
              maxLength={maxLength}
              value={english}
              onChange={(event) => setEnglish(event.target.value)}
              placeholder="Without one, the English pages show the text above."
              className="resize-none text-base"
            />
            <InputError field="status-body-en" message={errors.body_en} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <p className="text-muted-foreground text-xs">
              Shown on every page of the site for {lifetimeHours} hours.{' '}
              <span className={cn('tabular-nums', left < 20 && 'text-foreground font-medium')}>{left}</span>{' '}
              {left === 1 ? 'character' : 'characters'} left.
            </p>
            <Button type="submit" disabled={processing || body.trim().length < 2}>
              <Send data-icon="inline-start" aria-hidden="true" />
              Post
            </Button>
          </div>
        </>
      )}
    </Form>
  );
}

export default function StatusesIndex({
  statuses,
  pagination,
  maxLength,
  lifetimeHours,
  currentWork,
  currentWorkLimits,
}: StatusesPageProps) {
  const { formatMoment } = useDates();

  return (
    <>
      <Head title="Statuses" />

      <AdminPage
        title="Statuses"
        description="Now, for the welcome pages, and short updates that play like a story on every page of the site for a day."
      >
        <div className="flex flex-col gap-3 md:gap-4">
          <CurrentWorkForm currentWork={currentWork} limits={currentWorkLimits} />

          <Composer maxLength={maxLength} lifetimeHours={lifetimeHours} />

          {statuses.length === 0 ? (
            <div className="border-border text-muted-foreground p-gutter max-w-2xl rounded-2xl border border-dashed text-center text-sm md:p-8">
              No statuses yet.
            </div>
          ) : (
            <ul className="card max-w-2xl divide-y overflow-hidden">
              {statuses.map((status) => (
                <li key={status.id} className="p-gutter flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <p
                      lang="tr"
                      className={cn(
                        'text-base/6 break-words whitespace-pre-line',
                        !status.isActive && 'text-muted-foreground',
                      )}
                    >
                      <LinkedText text={status.body} newTab="(opens in a new tab)" />
                    </p>
                    {status.bodyEn && (
                      <p lang="en" className="text-muted-foreground mt-1 text-sm break-words whitespace-pre-line">
                        <LinkedText text={status.bodyEn} newTab="(opens in a new tab)" />
                      </p>
                    )}
                    <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-2 text-xs">
                      {status.isActive ? (
                        // By the clock, which has gone on since the server drew it.
                        <Badge suppressHydrationWarning>{timeLeft(status.expiresAt)}</Badge>
                      ) : (
                        <Badge variant="secondary">Expired</Badge>
                      )}
                      {status.createdAt && (
                        <time dateTime={status.createdAt} className="tabular-nums">
                          {formatMoment(status.createdAt)}
                        </time>
                      )}
                    </div>
                  </div>

                  <ConfirmDelete
                    action={destroy(status.id)}
                    title="Delete this status?"
                    description={
                      <>
                        <p className="text-foreground line-clamp-3">"{status.body}"</p>
                        <p>
                          {status.isActive
                            ? 'It leaves the site at once and is deleted for good.'
                            : 'It has already left the site; this removes it from the record too.'}{' '}
                          This can't be undone.
                        </p>
                      </>
                    }
                    confirmLabel="Delete status"
                    trigger={
                      <Button type="button" variant="ghost" size="icon-sm" aria-label="Delete status" title="Delete">
                        <Trash2 aria-hidden="true" />
                      </Button>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
          <div className="max-w-2xl">
            <Pager pagination={pagination} label="Status pages" />
          </div>
        </div>
      </AdminPage>
    </>
  );
}

StatusesIndex.layout = {
  breadcrumbs: [{ title: 'Statuses', href: index() }],
};
