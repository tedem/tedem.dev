import PostController from '@/actions/App/Http/Controllers/Admin/PostController';
import { isApple, MarkdownToolbar, useMarkdownKeys } from '@/components/admin/markdown-toolbar';
import PostStatusBadge from '@/components/admin/post-status-badge';
import InputError from '@/components/shared/form/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Kbd } from '@/components/ui/kbd';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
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
      <input type="hidden" name="locale" value={value} />
      <ToggleGroup
        type="single"
        variant="outline"
        spacing={0}
        value={value}
        onValueChange={(next) => next && onChange(next as Locale)}
        className="grid w-full grid-cols-2"
      >
        {(Object.keys(LOCALES) as Locale[]).map((locale) => (
          <ToggleGroupItem key={locale} value={locale} className="data-[state=on]:text-foreground">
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

  // The line tabs of shadcn/ui, squared off to the editor's frame with the rule on its edge.
  const tabClass =
    'h-10 flex-none rounded-none border-0 px-3 group-data-horizontal/tabs:after:-bottom-px focus-visible:ring-inset';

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
        <div className="border-input sticky top-16 z-[5] flex items-stretch border-b bg-[color-mix(in_oklch,var(--muted)_30%,var(--background))] group-has-data-[collapsible=icon]/sidebar-wrapper:top-12">
          <Tabs
            value={tab}
            onValueChange={(next) => (next === 'write' ? showWrite() : showPreview())}
            className="shrink-0 gap-0"
          >
            <TabsList variant="line" aria-label="Editor mode" className="h-10 gap-0 p-0">
              <TabsTrigger value="write" aria-controls="body" className={tabClass}>
                <PenLine className="size-3.5" aria-hidden="true" />
                Write
              </TabsTrigger>
              <TabsTrigger value="preview" aria-controls="body-preview" className={tabClass}>
                <Eye className="size-3.5" aria-hidden="true" />
                Preview
              </TabsTrigger>
            </TabsList>
          </Tabs>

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

        <div className="border-input text-muted-foreground flex items-center justify-between gap-4 border-t px-3 py-1.5 text-[0.6875rem] font-medium">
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
          <aside className="grid content-start gap-6 xl:sticky xl:top-24 xl:self-start">
            <div className="border-border grid gap-4 border p-4">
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
                <Kbd className="bg-primary-foreground/15 text-primary-foreground/80 ml-auto">
                  {isApple ? '⌘S' : 'Ctrl+S'}
                </Kbd>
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
              <Textarea
                id="description"
                name="description"
                defaultValue={post?.description ?? ''}
                required
                maxLength={300}
                rows={4}
                lang={locale}
                className="min-h-24 resize-y"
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
