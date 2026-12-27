import InputError from '@/components/shared/form/input-error';
import { fieldError } from '@/lib/field-error';
import { Badge } from '@/ui/badge';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { LANGUAGES } from '@/lib/languages';
import { selectClass } from '@/ui/select-class';
import { cn } from '@/lib/utils';
import { answer, destroy, index, update } from '@/routes/admin/questions';
import { destroy as deleteEmail } from '@/routes/admin/questions/email';
import type { AdminPagination, AdminQuestion, QuestionFilter } from '@/types';
import { ConfirmDelete } from '@/components/admin/confirm-dialog';
import AdminPage from '@/components/admin/page';
import { HalfWritten } from '@/components/admin/unsaved-changes';
import { useDates } from '@/hooks/use-dates';
import FilterTabs from '@/components/admin/filter-tabs';
import LimitedTextarea from '@/components/admin/limited-textarea';
import Pager from '@/components/admin/pager';
import { Form, Head } from '@inertiajs/react';
import { Check, ExternalLink, Lock, Mail, MessageCircleQuestion, Pencil, Reply, Trash2 } from 'lucide-react';
import { useState } from 'react';

/*
 * Questions from /ask. New ones land under "Pending"; answering one publishes both on the page
 * of its language, unless its asker wanted a private answer. An asker who left an address gets
 * the answer by email, once, and the address is removed; when that email can't be sent, the
 * question goes on waiting under "Pending". Editing corrects a question in place
 * (a typo, something too personal for the site) or moves it to the other language's page.
 */

type QuestionsPageProps = {
  questions: AdminQuestion[];
  pagination: AdminPagination;
  filter: QuestionFilter;
  counts: Record<QuestionFilter, number>;
  /** How long each may be, in characters. */
  limits: Limits;
};

type Limits = { question: number; answer: number };

const FILTERS: { value: QuestionFilter; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'answered', label: 'Answered' },
  { value: 'all', label: 'All' },
];

const EMPTY: Record<QuestionFilter, string> = {
  pending: 'Nothing waiting for an answer.',
  answered: 'No answered questions yet.',
  all: 'No questions yet.',
};

/** What saving the answer does, said before it's done. */
function outcome({ isPrivate, email }: AdminQuestion) {
  if (isPrivate) return email ? 'Goes only to the asker by email.' : "Private: It isn't shown on the site.";

  return email ? 'Shows on the site and goes to the asker by email.' : 'Shows on the site.';
}

function AnswerForm({
  question,
  maxLength,
  onDone,
}: {
  question: AdminQuestion;
  maxLength: number;
  onDone: () => void;
}) {
  const id = `answer-${question.id}`;
  // As it was when the form opened, not as a refused answer brings it back.
  const [version] = useState(question.answerVersion);

  return (
    <Form
      {...answer.form(question.id)}
      options={{ preserveScroll: true }}
      onSuccess={onDone}
      className="mt-6 flex flex-col gap-6"
    >
      {({ processing, errors, isDirty }) => (
        <>
          <HalfWritten dirty={isDirty} sending={processing} />
          <input type="hidden" name="version" value={version} />
          {/* Refused once for a newer answer, a second try replaces it. */}
          {errors.version && <input type="hidden" name="overwrite" value="1" />}
          <div className="grid gap-2">
            <Label htmlFor={id}>Answer</Label>
            <LimitedTextarea
              id={id}
              {...fieldError(id, errors.answer ?? errors.version, `${id}-outcome`)}
              name="answer"
              rows={5}
              required
              autoFocus
              maxLength={maxLength}
              lang={question.locale}
              defaultValue={question.answer ?? ''}
              className="min-h-20 resize-y"
            />
            <InputError field={id} message={errors.answer ?? errors.version} />
            <p id={`${id}-outcome`} className="text-muted-foreground text-xs">
              {errors.version && question.email
                ? "The newer answer has probably gone to the asker by email. This one is emailed only if that couldn't be sent."
                : outcome(question)}
            </p>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={onDone}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={processing}>
              <Reply data-icon="inline-start" aria-hidden="true" />
              {errors.version
                ? 'Replace the newer answer'
                : question.answeredAt
                  ? question.email
                    ? 'Save and send again'
                    : 'Save answer'
                  : question.isPrivate
                    ? 'Send answer'
                    : 'Publish answer'}
            </Button>
          </div>
        </>
      )}
    </Form>
  );
}

function EditForm({ question, maxLength, onDone }: { question: AdminQuestion; maxLength: number; onDone: () => void }) {
  const id = (field: string) => `question-${question.id}-${field}`;

  return (
    <Form
      {...update.form(question.id)}
      options={{ preserveScroll: true }}
      onSuccess={onDone}
      className="mt-6 flex flex-col gap-6"
    >
      {({ processing, errors, isDirty }) => (
        <>
          <HalfWritten dirty={isDirty} sending={processing} />
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor={id('name')}>Name (optional)</Label>
              <Input
                id={id('name')}
                {...fieldError(id('name'), errors.name)}
                name="name"
                defaultValue={question.name ?? ''}
                maxLength={80}
              />
              <InputError field={id('name')} message={errors.name} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor={id('locale')}>Language</Label>
              <select
                id={id('locale')}
                {...fieldError(id('locale'), errors.locale)}
                name="locale"
                defaultValue={question.locale}
                className={selectClass}
              >
                {Object.entries(LANGUAGES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <InputError field={id('locale')} message={errors.locale} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor={id('body')}>Question</Label>
            <LimitedTextarea
              id={id('body')}
              {...fieldError(id('body'), errors.body)}
              name="body"
              rows={3}
              required
              maxLength={maxLength}
              defaultValue={question.body}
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

function QuestionCard({
  question,
  limits,
  onAnswering,
}: {
  question: AdminQuestion;
  limits: Limits;
  /** Its answer form opened, or closed again. */
  onAnswering: (question: AdminQuestion, open: boolean) => void;
}) {
  const [mode, setMode] = useState<'view' | 'answer' | 'edit'>('view');
  const pending = question.answeredAt === null;
  // The answer is saved, but its email never left: The address would be gone otherwise.
  const unsent = !pending && question.email !== null;
  const waits = pending || unsent;
  const { formatMoment } = useDates();
  const name = question.name ?? 'Anonymous';

  return (
    <li className={cn('card p-gutter relative overflow-hidden', waits && 'ring-brand/40 ring-1')}>
      {/* A waiting question carries a bar in the brand color on its leading edge. */}
      {waits && <span aria-hidden="true" className="bg-brand absolute inset-y-0 left-0 w-1" />}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <span dir="auto" className="min-w-0 font-medium wrap-anywhere">
              {name}
            </span>
            <Badge variant={pending ? 'default' : 'outline'}>{pending ? 'Pending' : 'Answered'}</Badge>
            {unsent && <Badge variant="destructive">Email not sent</Badge>}
            <Badge variant="outline">{LANGUAGES[question.locale]}</Badge>
            {question.isPrivate && (
              <Badge variant="outline">
                <Lock aria-hidden="true" />
                Private
              </Badge>
            )}
          </p>
          {question.email && (
            <a
              href={`mailto:${question.email}`}
              className="text-muted-foreground hover:text-foreground mt-1 inline-flex items-center gap-1.5 text-xs wrap-anywhere"
            >
              <Mail className="size-3 shrink-0" aria-hidden="true" />
              {question.email}
            </a>
          )}
        </div>

        <div className="text-muted-foreground text-right text-xs">
          <time dateTime={question.createdAt} className="tabular-nums">
            {formatMoment(question.createdAt)}
          </time>
          {question.url && (
            <a
              href={question.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground mt-1 flex items-center justify-end gap-1.5"
            >
              View on the site
              <ExternalLink className="size-3" aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>

      {mode === 'edit' ? (
        <EditForm question={question} maxLength={limits.question} onDone={() => setMode('view')} />
      ) : (
        <p dir="auto" className="mt-4 text-base leading-6 font-medium break-words whitespace-pre-line">
          {question.body}
        </p>
      )}

      {mode === 'answer' && (
        <AnswerForm
          question={question}
          maxLength={limits.answer}
          onDone={() => {
            setMode('view');
            onAnswering(question, false);
          }}
        />
      )}

      {question.answer && mode !== 'answer' && (
        <p className="bg-muted/60 mt-4 rounded-lg px-4 py-3 text-sm leading-6 break-words whitespace-pre-line">
          {question.answer}
        </p>
      )}

      {unsent && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-destructive text-xs font-medium">
            The email with the answer couldn't be sent. Save the answer again to retry, or delete the address to give
            up.
          </p>
          {/* Not beside an open answer form, which says where the answer goes. */}
          {mode === 'view' && (
            <ConfirmDelete
              action={deleteEmail(question.id)}
              title={`Delete ${question.email}?`}
              description="The asker won't get the answer by email. This can't be undone."
              confirmLabel="Delete address"
              trigger={
                <Button type="button" variant="outline" size="sm">
                  Delete address
                </Button>
              }
            />
          )}
        </div>
      )}

      {mode === 'view' && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={pending ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              setMode('answer');
              onAnswering(question, true);
            }}
          >
            <Reply data-icon="inline-start" aria-hidden="true" />
            {pending ? 'Answer' : 'Edit answer'}
          </Button>

          <Button type="button" variant="ghost" size="sm" onClick={() => setMode('edit')}>
            <Pencil data-icon="inline-start" aria-hidden="true" />
            Edit question
          </Button>

          <ConfirmDelete
            action={destroy(question.id)}
            title={question.name ? `Delete the question by ${question.name}?` : 'Delete this anonymous question?'}
            description={
              <>
                <p className="text-foreground line-clamp-3">"{question.body}"</p>
                <p>
                  {pending ? 'The question is' : 'The question and its answer are'} deleted for good. This can't be
                  undone.
                </p>
              </>
            }
            confirmLabel="Delete question"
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

export default function QuestionsIndex({ questions, pagination, filter, counts, limits }: QuestionsPageProps) {
  // Answered somewhere else meanwhile, a question leaves the pending ones. With an answer to it
  // half written here, it stays until that's sent or given up.
  const [answering, setAnswering] = useState<AdminQuestion[]>([]);
  const shown = [...answering.filter((held) => !questions.some(({ id }) => id === held.id)), ...questions];
  const onAnswering = (question: AdminQuestion, open: boolean) =>
    setAnswering((all) => [...all.filter(({ id }) => id !== question.id), ...(open ? [question] : [])]);
  return (
    <>
      <Head title="Questions" />

      <AdminPage title="Questions" description="Visitors' questions appear on the site once you answer them.">
        <div>
          <FilterTabs
            label="Filter questions"
            tabs={FILTERS.map(({ value, label }) => ({
              key: value,
              label,
              count: counts[value],
              href: index({ query: { status: value } }).url,
              active: value === filter,
              urgent: value === 'pending',
            }))}
          />

          {shown.length === 0 ? (
            <div className="border-border text-muted-foreground p-gutter flex flex-col items-center gap-2 rounded-2xl border border-dashed text-center text-sm md:p-8">
              <MessageCircleQuestion className="size-4" aria-hidden="true" />
              {EMPTY[filter]}
            </div>
          ) : (
            <>
              <ul className="flex flex-col gap-3 md:gap-4">
                {shown.map((question) => (
                  <QuestionCard key={question.id} question={question} limits={limits} onAnswering={onAnswering} />
                ))}
              </ul>
              <Pager pagination={pagination} label="Question pages" />
            </>
          )}
        </div>
      </AdminPage>
    </>
  );
}

QuestionsIndex.layout = {
  breadcrumbs: [{ title: 'Questions', href: index() }],
};
