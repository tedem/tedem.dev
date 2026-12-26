import PostController from '@/actions/App/Http/Controllers/Admin/PostController';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';
import { MarkdownToolbar, useMarkdownKeys } from '@/components/admin/markdown-toolbar';
import { useIsApple } from '@/hooks/use-is-apple';
import PostStatusBadge from '@/components/admin/post-status-badge';
import InputError from '@/components/shared/form/input-error';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Kbd } from '@/ui/kbd';
import { Label } from '@/ui/label';
import { Spinner } from '@/ui/spinner';
import { Tabs, TabsList, TabsTrigger } from '@/ui/tabs';
import { Textarea } from '@/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/ui/toggle-group';
import { login, logout } from '@/routes';
import { preview as previewRoute } from '@/routes/admin/posts';
import { type Locale, LOCALES } from '@/i18n';
import type { EditablePost, PostStatus } from '@/types';
import type { GlobalEvent, Page } from '@inertiajs/core';
import { Form, router, usePage } from '@inertiajs/react';
import { ArrowRight, Eye, ExternalLink, FileText, PenLine } from 'lucide-react';
import { type ReactNode, type RefObject, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { guardBack } from '@/lib/back-guard';
import {
  draftKey,
  dropDraft,
  fieldsOf,
  isSaved,
  keepDraft,
  type PostDraft,
  type PostFields,
  readDraft,
  sameFields,
} from '@/lib/post-draft';
import { cn } from '@/lib/utils';
import { xsrfToken } from '@/lib/xsrf';

/*
 * The post editor, shared by the create and edit pages. The body is Markdown; the "Preview"
 * tab renders it on the server with the same renderer as the public page, so what you see
 * there is what gets published.
 */

type Tab = 'write' | 'preview';

/**
 * Same rules as PostRequest::slug on the server, to show what an empty slug will become:
 * "tedem.dev’i nasıl kurdum" -> "tedem-devi-nasil-kurdum".
 */
function slugify(text: string) {
  return (
    text
      // Apostrophes keep a Turkish suffix on its word ("dev’i" -> "devi").
      .replace(/['’ʼ]/g, '')
      // Letters with no decomposed form: dotless ı, and İ before lowercasing adds a dot.
      .replace(/ı/g, 'i')
      .replace(/İ/g, 'I')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  );
}

/** "2026-11-27T18:30" in the app's timezone, which is how the server reads the field. */
function nowIn(timeZone: string) {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());

  return parts.replace(' ', 'T');
}

/** The status a publish date gives, by the same rules as PostController::status on the server. */
function statusFor(publishedAt: string, now: string): PostStatus {
  if (!publishedAt) return 'draft';

  // Both are "2026-11-27T18:30" in the app's timezone, so they compare as text.
  return publishedAt <= now ? 'published' : 'scheduled';
}

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
const TIME_FORMAT = new Intl.DateTimeFormat('en-US', { timeStyle: 'short', timeZone: 'UTC' });

/** The moment a draft was kept, in the same form, by the clock of this device. */
function formatKept(time: number) {
  const date = new Date(time);

  return `${date.toLocaleDateString('en-US', { dateStyle: 'long' })}, at ${date.toLocaleTimeString('en-US', { timeStyle: 'short' })}`;
}

/** "November 27, 2026, at 6:30 PM" from the field's value, which already is in the app's timezone. */
function formatLocal(value: string) {
  const date = new Date(`${value}Z`);

  return Number.isNaN(date.getTime()) ? value : `${DATE_FORMAT.format(date)}, at ${TIME_FORMAT.format(date)}`;
}

/**
 * What saving does, from the date in the field and the date that is saved: the word on the
 * button and the sentence that explains it.
 */
function describeSave({
  publishedAt,
  savedAt,
  now,
  timeZone,
}: {
  publishedAt: string;
  savedAt: string;
  now: string;
  timeZone: string;
}) {
  const from = statusFor(savedAt, now);
  const to = statusFor(publishedAt, now);
  const at = `${formatLocal(publishedAt)} (${timeZone})`;

  if (to === 'draft') {
    return from === 'draft'
      ? { from, to, label: 'Save draft', effect: 'No date, so it stays a draft that only you can see.' }
      : from === 'published'
        ? {
            from,
            to,
            label: 'Unpublish',
            effect: 'No date: Saving takes the post off the site and keeps it as a draft.',
          }
        : { from, to, label: 'Save as draft', effect: 'No date: Saving cancels the schedule and keeps it as a draft.' };
  }

  if (to === 'scheduled') {
    if (from === 'published') {
      return { from, to, label: 'Schedule', effect: `Saving takes the post off the site until ${at}.` };
    }

    return from === 'scheduled' && publishedAt === savedAt
      ? { from, to, label: 'Save changes', effect: `Goes live on ${at}.` }
      : { from, to, label: 'Schedule', effect: `Saving schedules it to go live on ${at}.` };
  }

  return from === 'published'
    ? { from, to, label: 'Save changes', effect: `On the site, dated ${at}. Saved changes show at once.` }
    : { from, to, label: 'Publish now', effect: `Saving puts it on the site at once, dated ${at}.` };
}

/** The current minute in the app's timezone, so a date that passes while the page is open counts. */
function useNowIn(timeZone: string) {
  const [now, setNow] = useState(() => nowIn(timeZone));

  useEffect(() => {
    const timer = setInterval(() => setNow(nowIn(timeZone)), 5_000);
    return () => clearInterval(timer);
  }, [timeZone]);

  return [now, setNow] as const;
}

/**
 * The post's language, as a pair of radio buttons styled as a segmented control. The post
 * is listed only on that language's pages, and its URL gets the language's prefix.
 */
function LanguagePicker({
  value,
  onChange,
  error,
}: {
  value: Locale;
  onChange: (value: Locale) => void;
  error?: string;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm leading-none font-medium">Language</legend>
      <input type="hidden" name="locale" value={value} />
      <ToggleGroup
        type="single"
        spacing={0}
        value={value}
        onValueChange={(next) => next && onChange(next as Locale)}
        className="glass grid w-full grid-cols-2 gap-0.5 rounded-full p-1"
      >
        {(Object.keys(LOCALES) as Locale[]).map((locale) => (
          <ToggleGroupItem
            key={locale}
            value={locale}
            className="text-muted-foreground data-[state=on]:bg-foreground/10 data-[state=on]:text-foreground rounded-full!"
          >
            {LOCALES[locale].label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="text-muted-foreground text-xs">Listed on this language's pages only.</p>
      <InputError message={error} />
    </fieldset>
  );
}

/**
 * Grows the textarea with its text, so a long post reads down the page instead of in a
 * small box. CSS field-sizing does it where supported; elsewhere the height is set from
 * scrollHeight, keeping the page where it was while the box is measured.
 */
function useAutoGrow(textarea: RefObject<HTMLTextAreaElement | null>, value: string, visible: boolean) {
  useLayoutEffect(() => {
    const element = textarea.current;
    if (!element || !visible || CSS.supports('field-sizing', 'content')) return;

    const fit = () => {
      const scroll = window.scrollY;
      element.style.height = 'auto';
      element.style.height = `${element.scrollHeight + 2}px`;
      window.scrollTo({ top: scroll });
    };

    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [textarea, value, visible]);
}

/**
 * Keeps unsaved text on this device (lib/post-draft.ts) a moment after each change and as the
 * page goes away, and drops it once it's saved or taken back. Returns a way to drop it early.
 */
function useKeptDraft(id: number | undefined, fields: PostFields, version: string | null, dirty: boolean) {
  /** Writes what isn't kept yet. */
  const pending = useRef<(() => void) | null>(null);
  /** Whether a kept draft would be this form's; one from before may still wait for an answer. */
  const own = useRef(false);

  useEffect(() => {
    if (!dirty) {
      if (own.current) dropDraft(id);
      own.current = false;
      pending.current = null;
      return;
    }

    own.current = true;
    const keep = () => {
      pending.current = null;
      keepDraft(id, { fields, version, keptAt: Date.now() });
    };
    pending.current = keep;
    const timer = setTimeout(keep, 500);

    return () => clearTimeout(timer);
  }, [id, fields, version, dirty]);

  // Another tab with the same post dropped the draft as it saved, but it's this text's too now.
  useEffect(() => {
    if (!dirty) return;

    const keepAgain = (event: StorageEvent) => {
      if (event.key === draftKey(id) && event.newValue === null) {
        keepDraft(id, { fields, version, keptAt: Date.now() });
      }
    };
    window.addEventListener('storage', keepAgain);

    return () => window.removeEventListener('storage', keepAgain);
  }, [id, fields, version, dirty]);

  useEffect(() => {
    const flush = () => pending.current?.();
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  return () => {
    pending.current = null;
    own.current = false;
    dropDraft(id);
  };
}

/**
 * Asks before leaving with unsaved changes: Following a link inside the admin, logging out, or
 * going back or forward opens the dialog, and going on repeats that step. Closing or reloading
 * the tab can only show the browser's own prompt. Saving and deleting aren't leaving.
 */
function UnsavedChangesGuard({
  dirty,
  version,
  onDiscard,
}: {
  dirty: boolean;
  /** The saved post's: Each save gives the page another history entry to go back to. */
  version: string | null;
  onDiscard: () => void;
}) {
  const [step, setStep] = useState<GlobalEvent<'before'>['detail']['visit'] | 'history' | null>(null);
  const [open, setOpen] = useState(false);
  const leaving = useRef(false);

  // Right after a release, Inertia loads the next page from scratch instead of calling onSuccess.
  // It only does so on a way that was asked about or for a save, so nothing is left to ask.
  const leftByLoad = useEffectEvent(() => {
    if (leaving.current) onDiscard();
    leaving.current = true;
  });
  useEffect(() => router.on('location', () => leftByLoad()), []);

  useEffect(() => {
    if (!dirty) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!leaving.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    const removeRouterGuard = router.on('before', (event) => {
      const next = event.detail.visit;
      const leaves = next.method === 'get' || next.url.pathname === logout().url;
      // Hovering a menu link only loads it ahead.
      if (!leaves || next.prefetch || leaving.current) return;

      setStep(next);
      setOpen(true);
      return false;
    });

    // Back and forward can't be refused: By now the browser is on the other entry. The editor's
    // goes on top of it again before Inertia hears of it, which leaves the other one a step
    // behind, whichever way it was.
    const { pathname, href } = window.location;
    const entry: unknown = window.history.state;
    const removeBackGuard = guardBack(() => {
      if (leaving.current || window.location.pathname === pathname) return false;

      window.history.pushState(entry, '', href);
      setStep('history');
      setOpen(true);
      return true;
    });

    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      removeBackGuard();
      removeRouterGuard();
    };
  }, [dirty, version]);

  function leave() {
    if (!step) return;

    leaving.current = true;
    setOpen(false);

    if (step === 'history') {
      onDiscard();
      window.history.back();
      return;
    }

    router.visit(step.url, {
      method: step.method,
      data: step.data,
      preserveScroll: step.preserveScroll,
      preserveState: step.preserveState,
      replace: step.replace,
      // Only once it's gone: Without a connection the text is still here.
      onSuccess: onDiscard,
      // Still here, for example without a connection: Ask again next time.
      onFinish: () => (leaving.current = false),
    });
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      title="Leave without saving?"
      description="Your changes to this post aren't saved and will be lost."
      confirmLabel="Discard changes"
      cancelLabel="Keep editing"
      onConfirm={leave}
    />
  );
}

/** Why a save didn't get through, when it wasn't for something in the fields. */
type Failure = 'signed-out' | 'gone' | 'updating' | 'unreachable' | 'unexpected';

function failureFor(status: number): Failure {
  if (status === 401 || status === 419) return 'signed-out';
  if (status === 404) return 'gone';
  if (status === 503) return 'updating';

  return 'unexpected';
}

function FailureText({ failure }: { failure: Failure }) {
  switch (failure) {
    case 'signed-out':
      return (
        <>
          Not saved: You're signed out.{' '}
          <a href={login().url} target="_blank" rel="noopener" className="underline underline-offset-4">
            Sign in in a new tab
          </a>
          , then save here again.
        </>
      );
    case 'gone':
      return 'Not saved: This post has been deleted. Copy your text into a new one.';
    case 'updating':
      return 'Not saved: The site is being updated. Your text is still here; save again in a minute.';
    case 'unreachable':
      return "Not saved: The site can't be reached. Your text is still here; check your connection and save again.";
    case 'unexpected':
      return 'Not saved: Something went wrong on the server. Your text is still here; save again in a moment.';
  }
}

/*
 * The first save of a new post leads from its page to the editor of the saved one, which starts
 * anew. What was typed while it was on its way comes along, and so does the caret.
 */
type Handover = {
  sent: PostFields;
  fields: PostFields;
  focus: Focus | null;
};

type Focus = { id: string; caret: [number, number] | null };

let handover: Handover | null = null;

// Outside of the component: React's compiler reads a module's variable where its value is used,
// which would be after it's cleared.
function leaveHandover(next: Handover) {
  handover = next;
}

function takeHandover() {
  const given = handover;
  handover = null;

  return given;
}

function focusIn(form: HTMLFormElement | null): Focus | null {
  const active = document.activeElement;
  if (!active?.id || !form?.contains(active)) return null;

  const text = active instanceof HTMLTextAreaElement || (active instanceof HTMLInputElement && active.type === 'text');

  return { id: active.id, caret: text ? [active.selectionStart ?? 0, active.selectionEnd ?? 0] : null };
}

function restoreFocus({ id, caret }: Focus) {
  const field = document.getElementById(id);

  field?.focus({ preventScroll: true });
  if (caret && (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement)) {
    field.setSelectionRange(...caret);
  }
}

/** What was sent is saved, with the slug the server gave it. What was typed since then stays. */
function afterSave(fields: PostFields, sent: PostFields, slug: string): PostFields {
  return fields.slug === sent.slug ? { ...fields, slug } : fields;
}

/** Same pace as App\Models\Post::readingMinutes() on the server. */
const WORDS_PER_MINUTE = 200;

function BodyEditor({
  body,
  lang,
  onChange,
  error,
}: {
  body: string;
  /** The post's language, so the browser spell-checks the right one. */
  lang: Locale;
  onChange: (value: string) => void;
  error?: string;
}) {
  const [tab, setTab] = useState<Tab>('write');
  const [html, setHtml] = useState('');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const onKeyDown = useMarkdownKeys(textarea, onChange);
  /** The preview on its way; none while writing. */
  const rendering = useRef<AbortController | null>(null);

  useEffect(() => () => rendering.current?.abort(), []);

  useAutoGrow(textarea, body, tab === 'write');

  const words = body.trim() === '' ? 0 : body.trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));

  async function showPreview() {
    // A press on the tab asks twice: once as it goes down, and once as the tab gets the focus.
    if (rendering.current) return;

    const request = new AbortController();
    rendering.current = request;
    setTab('preview');
    setLoading(true);
    setFailed(false);

    try {
      const response = await fetch(previewRoute().url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': xsrfToken() },
        body: JSON.stringify({ body }),
        signal: request.signal,
      });

      if (!response.ok) throw new Error(String(response.status));

      setHtml(((await response.json()) as { html: string }).html);
    } catch {
      if (!request.signal.aborted) setFailed(true);
    } finally {
      // Left before it came, it has nothing to say about a preview that was opened since.
      if (!request.signal.aborted) setLoading(false);
    }
  }

  function showWrite() {
    rendering.current?.abort();
    rendering.current = null;
    setTab('write');
    // Back to writing where you left off.
    requestAnimationFrame(() => textarea.current?.focus());
  }

  // The line tabs, squared off to the editor's frame with the rule on its edge.
  const tabClass = 'h-8 flex-none border-0 after:hidden data-active:bg-foreground/10! focus-visible:ring-inset';

  return (
    <div className="grid min-w-0 grid-cols-1 gap-2">
      <Label htmlFor="body">Body</Label>

      {/* One frame for the tabs, the toolbar, the text, and the status line. It shows focus
          and errors for the textarea inside it, which has no border of its own. */}
      <div
        className={cn(
          'border-input bg-surface flex flex-col rounded-2xl border shadow-xs transition-[color,box-shadow]',
          'has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:ring-ring has-[textarea:focus-visible]:ring-2',
          error && 'border-destructive',
        )}
      >
        {/* A glass toolbar floating in the frame, under the page header, while a long post scrolls under it. */}
        <div className="glass sticky top-16 z-[5] mx-2 mt-2 flex items-center rounded-xl px-1">
          <Tabs
            value={tab}
            onValueChange={(next) => (next === 'write' ? showWrite() : showPreview())}
            className="shrink-0 gap-0"
          >
            <TabsList variant="line" aria-label="Editor mode" className="h-10! gap-0.5">
              <TabsTrigger value="write" aria-controls="body" className={tabClass}>
                <PenLine data-icon="inline-start" aria-hidden="true" />
                Write
              </TabsTrigger>
              <TabsTrigger value="preview" aria-controls="body-preview" className={tabClass}>
                <Eye data-icon="inline-start" aria-hidden="true" />
                Preview
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {tab === 'write' && (
            <>
              <span aria-hidden="true" className="bg-border my-3 w-px shrink-0" />
              {/* Scrolls sideways on narrow screens instead of wrapping onto a second row. */}
              <MarkdownToolbar
                textarea={textarea}
                controls="body"
                onChange={onChange}
                className="min-w-0 flex-1 px-1"
              />
            </>
          )}
        </div>

        {/* Stays mounted in "Preview" so the form still submits the body. */}
        <textarea
          ref={textarea}
          id="body"
          name="body"
          value={body}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          onInvalid={(event) => {
            // Hidden behind the preview, it can't show the browser's message about being empty,
            // and the save would end without a word.
            if (
              tab === 'write' ||
              event.currentTarget.form?.querySelector(':is(input, textarea):invalid') !== event.currentTarget
            )
              return;
            showWrite();
            requestAnimationFrame(() => textarea.current?.reportValidity());
          }}
          required
          spellCheck
          lang={lang}
          aria-invalid={error ? true : undefined}
          placeholder={'## A heading\n\nWrite in Markdown, or use the buttons above.'}
          className={cn(
            'placeholder:text-muted-foreground px-gutter block [field-sizing:content] min-h-112 w-full resize-none overflow-hidden bg-transparent py-4 font-mono text-sm leading-6 outline-none pointer-coarse:text-base pointer-coarse:leading-6',
            tab === 'preview' && 'hidden',
          )}
        />

        {tab === 'preview' && (
          <div id="body-preview" className="px-gutter min-h-112 py-4" aria-live="polite" aria-busy={loading}>
            {loading && (
              <p className="text-muted-foreground flex items-center gap-2 text-sm">
                <Spinner /> Rendering...
              </p>
            )}
            {!loading && failed && (
              <p className="text-destructive text-sm">The preview couldn't be rendered. Try again.</p>
            )}
            {!loading && !failed && (
              // Rendered on the server by App\Markdown\MarkdownRenderer, like the public page.
              <div className="post-body" dangerouslySetInnerHTML={{ __html: html }} />
            )}
          </div>
        )}

        <div className="border-input text-muted-foreground px-gutter flex items-center justify-between gap-4 rounded-b-2xl border-t py-2 text-xs font-medium">
          <span className="flex items-center gap-1.5">
            <FileText className="size-3" aria-hidden="true" />
            Markdown
          </span>
          <span className="tabular-nums">
            {words.toLocaleString('en')} {words === 1 ? 'word' : 'words'}
            {words > 0 && ` · ~${minutes} min read`}
          </span>
        </div>
      </div>

      <InputError message={error} />
    </div>
  );
}

function UnsavedNote({ className }: { className?: string }) {
  return (
    <p className={cn('text-muted-foreground flex items-center gap-1.5 text-xs', className)} role="status">
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-amber-500" />
      Unsaved changes
    </p>
  );
}

/**
 * Below xl the settings are under the body, thousands of pixels down in a long post, so the save button
 * floats at the foot of the screen there instead, with what the writer must know beside it.
 */
function SaveBar({
  label,
  processing,
  dirty,
  trouble,
}: {
  label: string;
  processing: boolean;
  dirty: boolean;
  /** Why the last save didn't get through. */
  trouble: ReactNode;
}) {
  return (
    <div
      data-save-bar=""
      className="glass glass-thick sticky bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-10 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl py-1.5 pr-1.5 pl-4 xl:hidden"
    >
      {processing ? (
        <span className="text-muted-foreground text-xs">Saving...</span>
      ) : trouble ? (
        <p className="text-destructive min-w-0 flex-1 basis-48 text-xs font-medium" role="alert">
          {trouble}
        </p>
      ) : dirty ? (
        <UnsavedNote />
      ) : (
        <span className="text-muted-foreground text-xs">No unsaved changes</span>
      )}
      <Button type="submit" disabled={processing} aria-describedby="save-effect" className="ml-auto h-11 max-w-full">
        {processing && <Spinner data-icon="inline-start" />}
        {label}
      </Button>
    </div>
  );
}

export default function PostForm({ post }: { post?: EditablePost }) {
  const { time } = usePage().props;
  const [fields, setFields] = useState(() => fieldsOf(post));
  /** What the server has, as far as this form knows. */
  const [saved, setSaved] = useState(fields);
  /** The post as this text knows it; the server refuses a save over a newer one. */
  const [version, setVersion] = useState(post?.version ?? null);
  /** Text kept from last time, until it's restored or discarded. */
  const [draft, setDraft] = useState<PostDraft | null>(null);
  const [conflict, setConflict] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const apple = useIsApple();
  /** What is on its way to the server; null while nothing is. */
  const [sending, setSending] = useState<PostFields | null>(null);
  const sent = useRef(fields);
  /** Sent, and not refused: This page may end with the saved post's, which comes after onFinish. */
  const accepted = useRef(false);
  /** Whose draft unsaved text is: this page's post's, or that of the one it was just saved as. */
  const [draftId, setDraftId] = useState(post?.id);
  const form = useRef<HTMLDivElement>(null);
  const overwrite = useRef(false);

  const { title, slug, description, body, publishedAt, locale } = fields;
  const set = (change: Partial<PostFields>) => setFields((current) => ({ ...current, ...change }));
  const dirty = !sameFields(fields, saved);
  const discard = useKeptDraft(draftId, fields, version, dirty);

  // After the first render, which the server draws too and knows no draft.
  useEffect(() => {
    const kept = readDraft(post?.id);
    if (!kept) return;

    if (isSaved(kept, fieldsOf(post))) dropDraft(post?.id);
    else setDraft(kept);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, for the post it opened with
  }, []);

  // As the first save's answer replaces this page. In layout effects, since the old page's end
  // runs right before the new page's start, with the caret still where it was.
  const handOver = useEffectEvent(() => {
    if (post || !accepted.current) return;

    leaveHandover({
      sent: sent.current,
      fields,
      focus: focusIn(form.current?.closest('form') ?? null),
    });
  });
  const takeOver = useEffectEvent(() => {
    const given = takeHandover();
    if (!post || !given) return;
    // Not if the way led to another post.
    if (!isSaved({ fields: given.sent }, fieldsOf(post))) return;

    setFields(sameFields(given.fields, given.sent) ? fieldsOf(post) : afterSave(given.fields, given.sent, post.slug));
    // Once the text is in the field: A new value moves the caret to its end.
    const { focus } = given;
    if (focus) queueMicrotask(() => restoreFocus(focus));
  });
  useLayoutEffect(() => {
    takeOver();
    return () => handOver();
  }, []);

  const action = post ? PostController.update.form(post.id) : PostController.store.form();
  const [now, setNow] = useNowIn(time.timezone);
  const saving = describeSave({ publishedAt, savedAt: post?.publishedAt ?? '', now, timeZone: time.timezone });
  const save = useRef<HTMLButtonElement>(null);

  // Mod+S saves, as in any editor, instead of the browser's "Save page as".
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 's') {
        event.preventDefault();
        // Not behind a question that is still open, such as "Leave without saving?".
        if (document.querySelector('[data-slot=dialog-content][data-state=open]')) return;
        if (!save.current?.disabled) save.current?.click();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Right after a release, Inertia loads the new post's page from scratch instead of calling
  // onSaved: That is a save too.
  const saveEndedElsewhere = useEffectEvent((path: string) => {
    const id = /\/posts\/(\d+)\/edit$/.exec(path)?.[1];
    if (post || !id) return;

    discard();
    // Until the page is gone, what is typed is the saved post's draft.
    setDraftId(Number(id));
  });
  useEffect(() => router.on('location', ({ detail }) => saveEndedElsewhere(detail.url.pathname)), []);

  /** What was sent is saved now. What was typed since then isn't. */
  const onSaved = (page: Page) => {
    // A new post goes on in the editor of its own page.
    if (!post) return discard();

    const { slug: given, version: current } = page.props.post as EditablePost;
    // An empty slug came back filled in.
    setFields((now) => afterSave(now, sent.current, given));
    setSaved({ ...sent.current, slug: given });
    setVersion(current);
  };

  return (
    <Form
      {...action}
      // Signed out, the server says so instead of leading away from here (bootstrap/app.php).
      headers={{ 'X-Stay-On-Page': 'true' }}
      transform={(data) => ({ ...data, version, overwrite: overwrite.current })}
      options={{ preserveScroll: true }}
      onStart={() => {
        sent.current = fields;
        accepted.current = true;
        setSending(fields);
        setFailure(null);
      }}
      onSuccess={onSaved}
      onError={(errors) => {
        accepted.current = false;
        setConflict('version' in errors);
      }}
      onCancel={() => (accepted.current = false)}
      // False keeps Inertia from showing the answer in place of the editor.
      onHttpException={({ status }) => {
        accepted.current = false;
        setFailure(failureFor(status));
        return false;
      }}
      onNetworkError={() => {
        accepted.current = false;
        setFailure('unreachable');
        return false;
      }}
      onFinish={() => {
        overwrite.current = false;
        setSending(null);
      }}
      className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-8"
    >
      {({ processing, errors, submit }) => {
        const trouble = failure ? (
          <FailureText failure={failure} />
        ) : (
          (errors.version ?? (Object.keys(errors).length > 0 && 'Not saved. Check the marked fields.'))
        );

        return (
          <>
            {/* While a save is on its way, only what was typed since it was sent is unsaved. */}
            <UnsavedChangesGuard
              dirty={sending ? !sameFields(fields, sending) : dirty}
              version={version}
              onDiscard={discard}
            />

            <ConfirmDialog
              open={draft !== null}
              // Everything but the button that discards it brings it back; nothing is saved by that.
              onOpenChange={() => {
                if (!draft) return;
                setFields(draft.fields);
                // One without a version was typed as this post was first saved.
                setVersion(draft.version ?? post?.version ?? null);
                setDraft(null);
              }}
              title="Restore your unsaved text?"
              description={`This device kept what you wrote here on ${draft ? formatKept(draft.keptAt) : ''}, and didn't save. Restoring puts it in the editor and changes nothing on the site.`}
              confirmLabel="Discard it"
              cancelLabel="Restore"
              onConfirm={() => {
                dropDraft(post?.id);
                setDraft(null);
              }}
            />

            <ConfirmDialog
              open={conflict}
              onOpenChange={setConflict}
              title="Replace the newer version?"
              description={
                <>
                  <p>This post was saved in another tab or on another device after you opened it here.</p>
                  <p>Replacing it with your text loses what was changed there. {saving.effect}</p>
                </>
              }
              confirmLabel="Replace it"
              cancelLabel="Keep editing"
              onConfirm={() => {
                setConflict(false);
                overwrite.current = true;
                submit();
              }}
            />

            <div ref={form} className="grid min-w-0 grid-cols-1 content-start gap-6">
              <div className="grid gap-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  name="title"
                  value={title}
                  onChange={(event) => set({ title: event.target.value })}
                  required
                  maxLength={200}
                  lang={locale}
                  className="text-base"
                />
                <InputError message={errors.title} />
              </div>

              <BodyEditor body={body} lang={locale} onChange={(value) => set({ body: value })} error={errors.body} />
            </div>

            {/* Beside the body on wide screens, it stays in view (the save button too) while a long post scrolls.
                In a low window it scrolls by itself, with room at its edges for shadows and focus rings. */}
            <aside className="grid content-start gap-6 xl:sticky xl:top-22 xl:-m-2 xl:max-h-[calc(100dvh-6rem)] xl:self-start xl:overflow-y-auto xl:p-2">
              <div className="card p-gutter grid gap-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">Status</span>
                  {/* The saved status, and the next one while saving would change it. */}
                  <span className="flex items-center gap-1.5">
                    <PostStatusBadge status={saving.from} />
                    {saving.to !== saving.from && (
                      <>
                        <ArrowRight className="text-muted-foreground size-3" aria-hidden="true" />
                        <span className="sr-only">becomes, once saved,</span>
                        <PostStatusBadge status={saving.to} />
                      </>
                    )}
                  </span>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="published_at">Publish date</Label>
                  <Input
                    id="published_at"
                    name="published_at"
                    type="datetime-local"
                    aria-describedby="save-effect"
                    value={publishedAt}
                    onChange={(event) => set({ publishedAt: event.target.value })}
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const current = nowIn(time.timezone);
                        // Together, or the new date would count as future until the next tick.
                        setNow(current);
                        set({ publishedAt: current });
                      }}
                    >
                      Now
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => set({ publishedAt: '' })}
                      disabled={!publishedAt}
                    >
                      Clear
                    </Button>
                  </div>
                  <p id="save-effect" role="status" className="text-muted-foreground text-xs leading-5 text-pretty">
                    {saving.effect}
                  </p>
                  <InputError message={errors.published_at} />
                </div>

                <Button
                  ref={save}
                  type="submit"
                  disabled={processing}
                  aria-describedby="save-effect"
                  aria-keyshortcuts={apple ? 'Meta+S' : 'Control+S'}
                  // Still there for Mod+S below xl, where SaveBar shows the button.
                  className="max-xl:hidden"
                >
                  {processing && <Spinner data-icon="inline-start" />}
                  {saving.label}
                  <Kbd className="bg-primary-foreground/15 text-primary-foreground/80 ml-auto">
                    {apple ? '⌘S' : 'Ctrl+S'}
                  </Kbd>
                </Button>
                {!processing && trouble ? (
                  <p className="text-destructive -mt-4 text-xs font-medium text-pretty max-xl:hidden" role="alert">
                    {trouble}
                  </p>
                ) : (
                  dirty && !processing && <UnsavedNote className="-mt-4 justify-center max-xl:hidden" />
                )}

                {post?.url && (
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-foreground flex items-center justify-center gap-2 text-sm"
                  >
                    View on site
                    <ExternalLink className="size-4" aria-hidden="true" />
                  </a>
                )}
              </div>

              <LanguagePicker value={locale} onChange={(next) => set({ locale: next })} error={errors.locale} />

              <div className="grid gap-2">
                <Label htmlFor="slug">Slug</Label>
                <Input
                  id="slug"
                  name="slug"
                  value={slug}
                  onChange={(event) => set({ slug: event.target.value })}
                  placeholder={slugify(title) || 'from-the-title'}
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  maxLength={200}
                  className="font-mono text-sm"
                />
                <p className="text-muted-foreground text-xs">Leave empty to use the title.</p>
                <InputError message={errors.slug} />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={description}
                  onChange={(event) => set({ description: event.target.value })}
                  required
                  maxLength={300}
                  rows={4}
                  lang={locale}
                  className="min-h-24 resize-y"
                />
                <p className="text-muted-foreground text-xs">Shown in post lists, search results, and link previews.</p>
                <InputError message={errors.description} />
              </div>
            </aside>

            <SaveBar label={saving.label} processing={processing} dirty={dirty} trouble={trouble} />
          </>
        );
      }}
    </Form>
  );
}
