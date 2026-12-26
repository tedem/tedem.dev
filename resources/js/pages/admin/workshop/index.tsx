import { ConfirmDelete, ConfirmDialog } from '@/components/admin/confirm-dialog';
import AdminPage from '@/components/admin/page';
import InputError from '@/components/shared/form/input-error';
import { Badge } from '@/ui/badge';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { announce, index, update } from '@/routes/admin/workshop';
import { destroy, store } from '@/routes/admin/workshop/notes';
import { destroy as unsubscribe } from '@/routes/admin/workshop/subscribers';
import type { AdminWorkshopNote, AdminWorkshopProject, Stage } from '@/types';
import { Form, Head, router } from '@inertiajs/react';
import { Plus, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';

/*
 * What /workshop shows: the stop each project stands at, moved as soon as another is chosen, and
 * the journal. Once a project is live, those who left an address for it can be written to; each
 * address is deleted when its email is sent. A project that is live counts as out on the whole
 * site, and one that isn't as coming soon.
 */

type WorkshopPageProps = {
  projects: AdminWorkshopProject[];
  notes: AdminWorkshopNote[];
  today: string;
  maxLength: number;
  /** How many emails go out at once. */
  perPress: number;
};

const STAGES: Record<Stage, string> = {
  idea: 'Idea',
  design: 'Design',
  build: 'Build',
  polish: 'Polish',
  live: 'Live',
};

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** For a moment, not a plain date: the day it was here. */
const FAILED_FORMAT = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long', year: 'numeric' });

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** A count in a sentence: "three", but "12". */
const inWords = (count: number) => ONES[count] ?? String(count);

const select =
  'border-input bg-background focus-visible:ring-ring h-9 rounded-md border px-3 text-sm outline-none focus-visible:ring-2 pointer-coarse:text-base';

/** Writes to those who wait for a project, after asking: An email can't be taken back. */
function Announce({ project, perPress }: { project: AdminWorkshopProject; perPress: number }) {
  const { key, name, subscribers } = project;
  const waiting = subscribers.length;
  const now = Math.min(waiting, perPress);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  function send() {
    let done = false;

    router.post(announce(key).url, undefined, {
      preserveScroll: true,
      onStart: () => {
        setBusy(true);
        setFailed(false);
      },
      onSuccess: () => {
        done = true;
        setOpen(false);
      },
      // The dialog says so itself, in place of the router's own error window.
      onHttpException: () => false,
      onNetworkError: () => false,
      onFinish: () => {
        setBusy(false);
        setFailed(!done);
      },
    });
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setFailed(false);
      }}
      title={`Tell ${waiting === 1 ? 'one person' : `${inWords(waiting)} people`} that ${name} is out?`}
      description={
        <p>
          {waiting > now
            ? `The first ${now} get their email now; send again for the rest.`
            : 'Each gets one email, and their address is deleted.'}{' '}
          A sent email can't be taken back.
        </p>
      }
      confirmLabel={now === 1 ? 'Send email' : `Send ${inWords(now)} emails`}
      confirmVariant="default"
      busy={busy}
      error={
        failed ? 'No answer came back. Some emails may have gone out: Reload the page to see who still waits.' : null
      }
      onConfirm={send}
      fallbackFocus={() => document.getElementById(`stage-${key}`)}
      trigger={
        <Button type="button">
          <Send data-icon="inline-start" aria-hidden="true" />
          Tell them it's out
        </Button>
      }
    />
  );
}

function ProjectRow({ project, perPress }: { project: AdminWorkshopProject; perPress: number }) {
  const { key, name, stage, subscribers } = project;
  const waiting = subscribers.length;

  return (
    <li className="p-gutter flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{name}</span>
          {waiting > 0 && <Badge variant="outline">{waiting} waiting</Badge>}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {stage === 'live' && waiting > 0 && <Announce project={project} perPress={perPress} />}
          <select
            id={`stage-${key}`}
            aria-label={`Stage of ${name}`}
            value={stage}
            onChange={(event) => router.put(update(key).url, { stage: event.target.value }, { preserveScroll: true })}
            className={select}
          >
            {Object.entries(STAGES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {waiting > 0 && (
        <details className="text-sm">
          <summary className="text-muted-foreground hover:text-foreground cursor-pointer text-xs">Addresses</summary>
          <ul className="mt-2 flex flex-col">
            {subscribers.map(({ id, email, failedAt }) => (
              <li key={id} className="flex items-center justify-between gap-4">
                <span className="min-w-0 break-words">
                  {email}
                  {failedAt && (
                    <span className="text-destructive block text-xs">
                      Its email couldn't be sent on{' '}
                      <time dateTime={failedAt}>{FAILED_FORMAT.format(new Date(failedAt))}</time>.
                    </span>
                  )}
                </span>
                <ConfirmDelete
                  action={unsubscribe(id)}
                  title={`Delete ${email}?`}
                  description={`They won't hear when ${name} is out. This can't be undone.`}
                  confirmLabel="Delete address"
                  trigger={
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Delete ${email}`} title="Delete">
                      <Trash2 aria-hidden="true" />
                    </Button>
                  }
                />
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

function NoteForm({ projects, today, maxLength }: Omit<WorkshopPageProps, 'notes' | 'perPress'>) {
  return (
    <Form
      {...store.form()}
      resetOnSuccess
      options={{ preserveScroll: true }}
      className="card p-gutter flex max-w-2xl flex-col gap-6"
    >
      {({ processing, errors }) => (
        <>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="note-project">About</Label>
              <select id="note-project" name="project" defaultValue="" className={select}>
                <option value="">This site</option>
                {projects.map(({ key, name }) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
              <InputError message={errors.project} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="note-date">Date</Label>
              <Input id="note-date" name="noted_on" type="date" required max={today} defaultValue={today} />
              <InputError message={errors.noted_on} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="note-tr">Note (Turkish)</Label>
            <Input id="note-tr" name="body_tr" lang="tr" required maxLength={maxLength} autoComplete="off" />
            <InputError message={errors.body_tr} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="note-en">Note (English)</Label>
            <Input id="note-en" name="body_en" lang="en" required maxLength={maxLength} autoComplete="off" />
            <InputError message={errors.body_en} />
          </div>
          <Button type="submit" disabled={processing} className="self-end">
            <Plus data-icon="inline-start" aria-hidden="true" />
            Add note
          </Button>
        </>
      )}
    </Form>
  );
}

export default function WorkshopIndex({ projects, notes, today, maxLength, perPress }: WorkshopPageProps) {
  return (
    <>
      <Head title="Workshop" />

      <AdminPage
        title="Workshop"
        description="Where each project stands on its way, and the journal beside it. A live one counts as out on the whole site."
      >
        <section aria-labelledby="projects-title" className="flex flex-col gap-4">
          <h2 id="projects-title" className="text-muted-foreground text-xs font-medium">
            Projects
          </h2>
          <ul className="card max-w-2xl divide-y overflow-hidden">
            {projects.map((project) => (
              <ProjectRow key={project.key} project={project} perPress={perPress} />
            ))}
          </ul>
        </section>

        <section aria-labelledby="journal-title" className="flex flex-col gap-4">
          <h2 id="journal-title" className="text-muted-foreground text-xs font-medium">
            Journal
          </h2>
          <NoteForm projects={projects} today={today} maxLength={maxLength} />

          {notes.length === 0 ? (
            <div className="border-border text-muted-foreground p-gutter max-w-2xl rounded-2xl border border-dashed text-center text-sm md:p-8">
              No notes yet.
            </div>
          ) : (
            <ul className="card max-w-2xl divide-y overflow-hidden">
              {notes.map((note) => (
                <li key={note.id} className="p-gutter flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <p lang="tr" className="text-base/6 font-medium break-words">
                      {note.bodyTr}
                    </p>
                    <p lang="en" className="text-muted-foreground mt-1 text-sm break-words">
                      {note.bodyEn}
                    </p>
                    <p className="text-muted-foreground mt-2 text-xs">
                      {note.project ?? 'This site'} ·{' '}
                      <time dateTime={note.date}>{DATE_FORMAT.format(new Date(`${note.date}T00:00:00Z`))}</time>
                    </p>
                  </div>
                  <ConfirmDelete
                    action={destroy(note.id)}
                    title="Delete this note?"
                    description={
                      <>
                        <p className="text-foreground line-clamp-3">"{note.bodyEn}"</p>
                        <p>It leaves the site at once and is deleted for good. This can't be undone.</p>
                      </>
                    }
                    confirmLabel="Delete note"
                    trigger={
                      <Button type="button" variant="ghost" size="icon-sm" aria-label="Delete note" title="Delete">
                        <Trash2 aria-hidden="true" />
                      </Button>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </AdminPage>
    </>
  );
}

WorkshopIndex.layout = {
  breadcrumbs: [{ title: 'Workshop', href: index() }],
};
