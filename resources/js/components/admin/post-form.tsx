import PostController from '@/actions/App/Http/Controllers/Admin/PostController';
import { isApple, MarkdownToolbar, useMarkdownKeys } from '@/components/admin/markdown-toolbar';
import PostStatusBadge from '@/components/admin/post-status-badge';
import InputError from '@/components/shared/form/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { preview as previewRoute } from '@/routes/admin/posts';
import { type Locale, LOCALES } from '@/i18n';
import type { EditablePost } from '@/types';
import { Form, router, usePage } from '@inertiajs/react';
import { Eye, ExternalLink, FileText, PenLine } from 'lucide-react';
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { xsrfToken } from '@/lib/xsrf';

/*
 * The post editor, shared by the create and edit pages. The body is Markdown; the Preview
 * tab renders it on the server with the same renderer as the public page, so what you see
 * there is what gets published.
 */

type Tab = 'write' | 'preview';

const textareaClass =
  'border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]';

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
      <div className="border-input grid grid-cols-2 gap-1 rounded-md border p-1">
        {(Object.keys(LOCALES) as Locale[]).map((locale) => (
          <label
            key={locale}
            className="has-checked:bg-muted has-focus-visible:ring-ring/50 text-muted-foreground has-checked:text-foreground flex cursor-pointer items-center justify-center rounded-sm px-3 py-1.5 text-sm transition-colors has-checked:font-medium has-focus-visible:ring-[3px]"
          >
            <input
              type="radio"
              name="locale"
              value={locale}
              checked={value === locale}
              onChange={() => onChange(locale)}
              className="sr-only"
            />
            {LOCALES[locale].label}
          </label>
        ))}
      </div>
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
 * Asks before leaving with unsaved changes: closing or reloading the tab (the browser's own
 * prompt) and following a link inside the admin. Saving and deleting are not leaving.
 */
function UnsavedChangesGuard({ dirty }: { dirty: boolean }) {
  useEffect(() => {
    if (!dirty) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);

    const removeRouterGuard = router.on('before', (event) => {
      if (event.detail.visit.method !== 'get') return;

      return window.confirm('You have unsaved changes. Leave without saving?');
    });

    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      removeRouterGuard();
    };
  }, [dirty]);

  return null;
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

  useAutoGrow(textarea, body, tab === 'write');

  const words = body.trim() === '' ? 0 : body.trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));

  async function showPreview() {
    setTab('preview');
    setLoading(true);
    setFailed(false);

    try {
      const response = await fetch(previewRoute().url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': xsrfToken() },
        body: JSON.stringify({ body }),
      });

      if (!response.ok) throw new Error(String(response.status));

      setHtml(((await response.json()) as { html: string }).html);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  function showWrite() {
    setTab('write');
    // Back to writing where you left off.
    requestAnimationFrame(() => textarea.current?.focus());
  }

  const tabClass = (active: boolean) =>
    cn(
      'focus-visible:ring-ring/50 relative flex h-10 items-center gap-1.5 px-3 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-inset',
      active
        ? 'text-foreground after:bg-foreground font-medium after:absolute after:inset-x-0 after:-bottom-px after:h-0.5'
        : 'text-muted-foreground hover:text-foreground',
    );

  return (
    <div className="grid min-w-0 grid-cols-1 gap-2">
      <Label htmlFor="body">Body</Label>

      {/* One frame for the tabs, the toolbar, the text and the status line. It shows focus
          and errors for the textarea inside it, which has no border of its own. */}
      <div
        className={cn(
          'border-input flex flex-col border shadow-xs transition-[color,box-shadow]',
          'has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:ring-ring/50 has-[textarea:focus-visible]:ring-[3px]',
          error && 'border-destructive',
        )}
      >
        {/* Stays at the top of the window while a long post scrolls under it. */}
        <div className="border-input sticky top-0 z-10 flex items-stretch border-b bg-[color-mix(in_oklch,var(--muted)_30%,var(--background))]">
          <div role="tablist" aria-label="Editor mode" className="flex shrink-0">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'write'}
              aria-controls="body"
              className={tabClass(tab === 'write')}
              onClick={showWrite}
            >
              <PenLine className="size-3.5" aria-hidden="true" />
              Write
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'preview'}
              aria-controls="body-preview"
              className={tabClass(tab === 'preview')}
              onClick={showPreview}
            >
              <Eye className="size-3.5" aria-hidden="true" />
              Preview
            </button>
          </div>

          {tab === 'write' && (
            <>
              <span aria-hidden="true" className="bg-border my-2.5 w-px shrink-0" />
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

        {/* Stays mounted in Preview so the form still submits the body. */}
        <textarea
          ref={textarea}
          id="body"
          name="body"
          value={body}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          required
          spellCheck
          lang={lang}
          aria-invalid={error ? true : undefined}
          placeholder={'## A heading\n\nWrite in Markdown, or use the buttons above.'}
          className={cn(
            'placeholder:text-muted-foreground block [field-sizing:content] min-h-112 w-full resize-none overflow-hidden bg-transparent px-4 py-3 font-mono text-sm leading-6 outline-none',
            tab === 'preview' && 'hidden',
          )}
        />

        {tab === 'preview' && (
          <div id="body-preview" className="min-h-112 px-4 py-3" aria-live="polite" aria-busy={loading}>
            {loading && (
              <p className="text-muted-foreground flex items-center gap-2 text-sm">
                <Spinner /> Rendering…
              </p>
            )}
            {!loading && failed && (
              <p className="text-destructive text-sm">The preview could not be rendered. Try again.</p>
            )}
            {!loading && !failed && (
              // Rendered on the server by App\Markdown\MarkdownRenderer, like the public page.
              <div className="post-body" dangerouslySetInnerHTML={{ __html: html }} />
            )}
          </div>
        )}

        <div className="border-input text-muted-foreground flex items-center justify-between gap-4 border-t px-3 py-1.5 font-mono text-[0.6875rem]">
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

export default function PostForm({ post }: { post?: EditablePost }) {
  const { time } = usePage().props;
  const [title, setTitle] = useState(post?.title ?? '');
  const [body, setBody] = useState(post?.body ?? '');
  const [publishedAt, setPublishedAt] = useState(post?.publishedAt ?? '');
  const [locale, setLocale] = useState<Locale>(post?.locale ?? 'tr');

  const action = post ? PostController.update.form(post.id) : PostController.store.form();
  const save = useRef<HTMLButtonElement>(null);

  // Mod+S saves, as in any editor, instead of the browser's "Save page as".
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (!save.current?.disabled) save.current?.click();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <Form
      {...action}
      options={{ preserveScroll: true }}
      // After a save the saved values are the new baseline, so the form is clean again.
      setDefaultsOnSuccess
      className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_20rem]"
    >
      {({ processing, errors, isDirty }) => (
        <>
          <UnsavedChangesGuard dirty={isDirty && !processing} />

          <div className="grid min-w-0 grid-cols-1 content-start gap-6">
            <div className="grid gap-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                name="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                maxLength={200}
                lang={locale}
                className="text-base"
              />
              <InputError message={errors.title} />
            </div>

            <BodyEditor body={body} lang={locale} onChange={setBody} error={errors.body} />
          </div>

          {/* Beside the body on wide screens, it stays in view (Save included) while a long post scrolls. */}
          <aside className="grid content-start gap-6 xl:sticky xl:top-4 xl:self-start">
            <div className="border-sidebar-border/70 dark:border-sidebar-border grid gap-4 rounded-xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">Status</span>
                <PostStatusBadge status={post?.status ?? 'draft'} />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="published_at">Publish date</Label>
                <Input
                  id="published_at"
                  name="published_at"
                  type="datetime-local"
                  value={publishedAt}
                  onChange={(event) => setPublishedAt(event.target.value)}
                />
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPublishedAt(nowIn(time.timezone))}
                  >
                    Now
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPublishedAt('')}
                    disabled={!publishedAt}
                  >
                    Clear
                  </Button>
                </div>
                <p className="text-muted-foreground text-xs leading-5">
                  Empty keeps it a draft; a future date schedules it. Times are {time.timezone}.
                </p>
                <InputError message={errors.published_at} />
              </div>

              <Button
                ref={save}
                type="submit"
                disabled={processing}
                aria-keyshortcuts={isApple ? 'Meta+S' : 'Control+S'}
              >
                {processing && <Spinner />}
                {post ? 'Save' : 'Create post'}
                <kbd className="ml-auto font-mono text-[0.6875rem] font-normal opacity-60">
                  {isApple ? '⌘S' : 'Ctrl+S'}
                </kbd>
              </Button>
              {isDirty && !processing && (
                <p
                  className="text-muted-foreground -mt-2 flex items-center justify-center gap-1.5 text-xs"
                  role="status"
                >
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />
                  Unsaved changes
                </p>
              )}

              {post?.url && (
                <a
                  href={post.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-foreground flex items-center justify-center gap-1.5 text-sm"
                >
                  View on site
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              )}
            </div>

            <LanguagePicker value={locale} onChange={setLocale} error={errors.locale} />

            <div className="grid gap-2">
              <Label htmlFor="slug">Slug</Label>
              <Input
                id="slug"
                name="slug"
                defaultValue={post?.slug ?? ''}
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
              <textarea
                id="description"
                name="description"
                defaultValue={post?.description ?? ''}
                required
                maxLength={300}
                rows={4}
                lang={locale}
                className={textareaClass}
              />
              <p className="text-muted-foreground text-xs">Shown in post lists, search results and link previews.</p>
              <InputError message={errors.description} />
            </div>
          </aside>
        </>
      )}
    </Form>
  );
}
