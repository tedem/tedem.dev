import { LegalLink } from '@/components/site/legal-link';
import { StatusDot } from '@/components/site/status-dot';
import { Button } from '@/ui/button';
import { Input } from '@/ui/input';
import { Label } from '@/ui/label';
import { Textarea } from '@/ui/textarea';
import { useEarlyForm, useHydrated } from '@/hooks/use-early-form';
import { formatPostDate, type Locale, useLocale, useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import type { PostComment } from '@/types';
import { useForm, usePage } from '@inertiajs/react';
import { ArrowRight, BadgeCheck, CornerDownRight, MessageSquare, Send } from 'lucide-react';
import { Fragment, type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';

/*
 * Comments under a post: the approved ones (replies one level deep), then a form. New
 * comments wait for review in the admin area (App\Http\Controllers\Admin\CommentController),
 * so a sent form turns into a thank-you note instead of showing the comment at once.
 * Bodies are plain text: React escapes them, and `whitespace-pre-line` keeps line breaks.
 * Web addresses in them become links marked rel="ugc nofollow", since readers wrote them.
 */

/** Keep in step with App\Models\Comment::MAX_LENGTH. */
const MAX_LENGTH = 2000;

/** Keep in step with App\Http\Controllers\Site\CommentController::HONEYPOT. */
// Deliberately meaningless: Browser autofill and password managers fill fields named like
// "website" or "url" even when hidden, which would drop real readers' comments.
const HONEYPOT = 'hp_field';

const focusRing =
  'rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

type PostRef = { slug: string; publicId: string };

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const countAll = (comments: readonly PostComment[]) =>
  comments.reduce((total, comment) => total + 1 + comment.replies.length, 0);

function initials(name: string, locale: Locale) {
  // By character, not by code unit: Half of an emoji shows as a question mark.
  const parts = name
    .trim()
    .split(/\s+/)
    .map((part) => Array.from(part));
  const letters = parts.length > 1 ? [parts[0][0], parts[parts.length - 1][0]] : parts[0].slice(0, 2);
  // In Turkish, "i" becomes "İ".
  return letters.join('').toLocaleUpperCase(locale) || '?';
}

/** http(s) addresses in a comment, up to the next space or angle bracket. */
const URL_PATTERN = /https?:\/\/[^\s<>"]+/giu;

/** `URL.canParse` is missing in Safari before 17, where calling it took the whole page down. */
function isUrl(text: string) {
  try {
    return Boolean(new URL(text));
  } catch {
    return false;
  }
}

const BRACKETS: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

/**
 * An address without the punctuation of the sentence around it, as in "(see https://x.dev)." A
 * closing bracket stays when its other half is in the address, as in Wikipedia's.
 */
function trimAddress(address: string) {
  let end = address.length;

  while (end > 0) {
    const last = address[end - 1];
    const rest = address.slice(0, end);
    const isPaired = last in BRACKETS && rest.split(last).length <= rest.split(BRACKETS[last]).length;

    if (isPaired || !/[.,;:!?'")\]}]/u.test(last)) break;
    end--;
  }

  return address.slice(0, end);
}

/** Reader-written links: not endorsed (ugc, nofollow), and the new tab can't reach back. */
const UGC_REL = 'ugc nofollow noopener noreferrer';

/** A text with its web addresses turned into links, by default a reader's. Everything else stays text. */
export function Linkified({ text, rel = UGC_REL }: { text: string; rel?: string }) {
  const parts: ReactNode[] = [];
  let last = 0;

  for (const match of text.matchAll(URL_PATTERN)) {
    const url = trimAddress(match[0]);
    const start = match.index;

    if (!isUrl(url)) {
      continue;
    }

    parts.push(text.slice(last, start));
    parts.push(
      <a
        key={start}
        href={url}
        target="_blank"
        rel={rel}
        className={cn(
          'text-foreground decoration-foreground/30 hover:decoration-foreground active:decoration-foreground underline underline-offset-4',
          focusRing,
        )}
      >
        {url}
      </a>,
    );
    last = start + url.length;
  }

  parts.push(text.slice(last));

  return parts;
}

/** Turns {terms} and {privacy} in the form notice into links to those pages. */
function useNotice() {
  const t = useMessages();
  const link =
    'text-foreground decoration-border hover:decoration-foreground active:decoration-foreground underline underline-offset-4';

  const tokens: Record<string, ReactNode> = {
    terms: <LegalLink page="terms" className={cn(link, focusRing)} />,
    privacy: <LegalLink page="privacy" className={cn(link, focusRing)} />,
  };

  return t.comments.form.notice.split(/(\{\w+\})/).map((part, index) => {
    const token = /^\{(\w+)\}$/.exec(part)?.[1];
    return <Fragment key={index}>{token && token in tokens ? tokens[token] : part}</Fragment>;
  });
}

/* -------------------------------------------------------------------------- */
/* Comment                                                                    */
/* -------------------------------------------------------------------------- */

function Avatar({ name, owner }: { name: string; owner: boolean }) {
  const locale = useLocale();

  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full border text-xs font-medium',
        owner ? 'border-foreground bg-foreground text-background' : 'border-border bg-muted text-muted-foreground',
      )}
    >
      {initials(name, locale)}
    </span>
  );
}

function CommentItem({
  comment,
  post,
  replyingTo,
  onReply,
  onDraft,
}: {
  comment: PostComment;
  post: PostRef;
  /** Id of the comment whose reply form is open, if any. */
  replyingTo?: number | null;
  onReply?: (id: number | null) => void;
  onDraft?: (draft: Draft) => void;
}) {
  const locale = useLocale();
  const t = useMessages();
  const isReply = onReply === undefined;
  const open = replyingTo === comment.id;
  const replyButton = useRef<HTMLButtonElement>(null);
  /** The form had the focus, and it's gone. */
  const closeReply = () => {
    onReply?.(null);
    replyButton.current?.focus();
  };

  return (
    <article id={`comment-${comment.id}`} aria-labelledby={`comment-${comment.id}-author`} className="scroll-mt-24">
      <div className="flex gap-3">
        <Avatar name={comment.name} owner={comment.isOwner} />

        <div className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 id={`comment-${comment.id}-author`} dir="auto" className="min-w-0 font-medium wrap-anywhere">
              {comment.name}
            </h3>
            {comment.isOwner && (
              <span className="chip border-foreground/30 border">
                <BadgeCheck className="size-3" aria-hidden="true" />
                {t.comments.author}
              </span>
            )}
            <a
              href={`#comment-${comment.id}`}
              className={cn(
                'touch-hit text-muted-foreground hover:text-foreground active:text-foreground text-xs font-medium tabular-nums',
                focusRing,
              )}
            >
              <time dateTime={comment.createdAt}>{formatPostDate(comment.createdAt.slice(0, 10), locale)}</time>
            </a>
          </header>

          <p dir="auto" className="text-foreground/90 mt-2 max-w-[34rem] leading-7 break-words whitespace-pre-line">
            <Linkified text={comment.body} />
          </p>

          {!isReply && (
            <Button
              ref={replyButton}
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => onReply(open ? null : comment.id)}
              aria-expanded={open}
              aria-label={t.comments.replyTo(comment.name)}
              className="text-muted-foreground mt-2 -ml-1.5"
            >
              <CornerDownRight data-icon="inline-start" aria-hidden="true" />
              {t.comments.reply}
            </Button>
          )}
        </div>
      </div>

      {!isReply && (comment.replies.length > 0 || open) && (
        // Half of the avatar to the side, so the line comes down from its center.
        <div className="border-border mt-6 ml-[calc(2.25rem/2)] flex flex-col gap-6 border-l pl-6 sm:pl-8">
          {comment.replies.map((reply) => (
            <CommentItem key={reply.id} comment={reply} post={post} />
          ))}

          {open && (
            <CommentForm post={post} parent={comment} onDraft={onDraft} onCancel={closeReply} onSent={closeReply} />
          )}
        </div>
      )}
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* Form                                                                       */
/* -------------------------------------------------------------------------- */

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} className="text-destructive text-xs leading-5">
      {message}
    </p>
  );
}

function Sent({ action, onAction, note }: { action: string; onAction: () => void; note?: string }) {
  const t = useMessages();
  const ref = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLParagraphElement>(null);

  // The form had the focus, and it's gone: The thanks take it, which also reads them out. The form
  // is taller than this note, so the page shrinks under the reader; bring it into view.
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  return (
    <div
      ref={ref}
      className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 scroll-mt-24 scroll-mb-8"
    >
      <p ref={title} tabIndex={-1} className="flex items-center gap-3 font-medium outline-none">
        <StatusDot />
        {t.comments.sent.title}
      </p>
      <p className="text-muted-foreground mt-2 text-sm leading-6">{t.comments.sent.text}</p>
      {/* The note can come later, when the comment that a reply was written to is gone. */}
      <div role="status">{note && <p className="mt-4 max-w-prose text-sm leading-6">{note}</p>}</div>
      <Button type="button" variant="outline" size="sm" onClick={onAction} className="mt-6">
        {action}
        <ArrowRight data-icon="inline-end" aria-hidden="true" />
      </Button>
    </div>
  );
}

/** What was written in a reply, for the form under the comments if there's nothing left to reply to. */
type Draft = { author_name: string; author_email: string; body: string };

function CommentForm({
  post,
  parent,
  restores = true,
  orphan,
  onDraft,
  onCancel,
  onSent,
}: {
  post: PostRef;
  /** The comment being replied to; none for a new top-level comment. */
  parent?: PostComment;
  /** False when what the page brought back (use-early-form.ts) belongs to a reply. */
  restores?: boolean;
  /** A reply whose comment is gone, to go on with here. */
  orphan?: Draft | null;
  /** Hears of every change. */
  onDraft?: (draft: Draft) => void;
  onCancel?: () => void;
  onSent?: () => void;
}) {
  const t = useMessages();
  const routes = useRoutes();
  const notice = useNotice();
  const id = useId();
  // The comment didn't arrive, and not for something in it: no answer, or not one we know.
  const [trouble, setTrouble] = useState<'unreachable' | 'unexpected' | null>(null);
  const [refusals, setRefusals] = useState(0);

  const form = useForm({
    author_name: '',
    author_email: '',
    body: '',
    parent_id: parent?.id ?? null,
    [HONEYPOT]: '',
  });

  // The server doesn't see the part after "#"; with it, each form on the page has its own action.
  const action = routes.comment(post).url + (parent ? `#comment-${parent.id}` : '');
  const root = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  const early = useEarlyForm(
    'comment',
    action,
    (typed, errors) => {
      form.setData((data) => ({
        ...data,
        author_name: typed.author_name ?? '',
        author_email: typed.author_email ?? '',
        body: typed.body ?? '',
      }));
      form.setError(errors as Partial<typeof form.errors>);
    },
    restores,
  );
  const [sent, setSent] = useState(early.sent !== null);

  const { author_name, author_email, body } = form.data;
  useEffect(() => {
    onDraft?.({ author_name, author_email, body });
  }, [onDraft, author_name, author_email, body]);

  // Not over a comment that's on its way, nor in place of the thanks for it.
  const waits = sent || form.processing;
  const [taken, setTaken] = useState<Draft | null>(null);
  useEffect(() => {
    if (!orphan || waits || taken === orphan) return;
    setTaken(orphan);
    form.setData((data) => ({
      ...data,
      author_name: data.author_name || orphan.author_name,
      author_email: data.author_email || orphan.author_email,
      body: data.body.trim() === '' ? orphan.body : `${data.body.trimEnd()}\n\n${orphan.body}`,
    }));
    form.setError('parent_id', 'gone');
    requestAnimationFrame(() => field.current?.focus());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each reply that lost its comment
  }, [orphan, taken, waits]);

  // The server's messages aren't localized; every error is worded here instead.
  const errors = {
    name: form.errors.author_name && t.comments.errors.name,
    email: form.errors.author_email && t.comments.errors.email,
    body: form.errors.body && t.comments.errors.body(MAX_LENGTH),
    form:
      (trouble && t.comments.errors[trouble]) ||
      ('form' in form.errors && t.comments.errors.throttled) ||
      (form.errors.parent_id && t.comments.errors.parent) ||
      undefined,
  };

  /** Says what went wrong on the way. False keeps Inertia from showing the answer itself. */
  const fail = (what: 'unreachable' | 'unexpected') => {
    setTrouble(what);
    setRefusals((count) => count + 1);
    return false;
  };

  /** Changes a field and takes back what was said about it. */
  const write = (key: 'author_name' | 'author_email' | 'body', value: string) => {
    form.setData(key, value);
    form.clearErrors(key);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (form.processing) return;
    setTrouble(null);
    form.post(routes.comment(post).url, {
      preserveScroll: true,
      onNetworkError: () => fail('unreachable'),
      onHttpException: () => fail('unexpected'),
      onSuccess: () => {
        form.reset();
        setSent(true);
      },
      onError: () => {
        setRefusals((count) => count + 1);
        // Once the errors are on the page: the first field that needs another look.
        requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());
      },
    });
  };

  if (sent) {
    // A reply's note closes the thread's form; a top-level one offers a fresh form.
    return parent && onSent ? (
      <Sent action={t.comments.sent.close} onAction={onSent} />
    ) : (
      <Sent
        action={t.comments.sent.again}
        onAction={() => {
          setSent(false);
          requestAnimationFrame(() => field.current?.focus());
        }}
        note={orphan && taken !== orphan ? t.comments.errors.parent : undefined}
      />
    );
  }

  const title = parent ? t.comments.form.replyTitle(parent.name) : t.comments.form.title;

  return (
    <form
      ref={root}
      onSubmit={submit}
      method="post"
      action={action}
      aria-labelledby={`${id}-title`}
      noValidate={early.hydrated}
      className="flex flex-col gap-6"
    >
      <h3 id={`${id}-title`} className={parent ? 'sr-only' : 'text-lg font-medium tracking-tight'}>
        {title}
      </h3>

      {parent && <input type="hidden" name="parent_id" value={parent.id} />}

      {/* Honeypot: off-screen, out of the tab order, and opted out of autofill, so only bots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-${HONEYPOT}`}>Leave this field empty</label>
        <input
          id={`${id}-${HONEYPOT}`}
          name={HONEYPOT}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          data-1p-ignore
          data-lpignore="true"
          data-bwignore
          data-form-type="other"
          value={form.data[HONEYPOT]}
          onChange={(event) => form.setData(HONEYPOT, event.target.value)}
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-name`}>{t.comments.form.name}</Label>
          <Input
            id={`${id}-name`}
            name="author_name"
            type="text"
            autoComplete="name"
            required
            maxLength={80}
            value={form.data.author_name}
            onChange={(event) => write('author_name', event.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? `${id}-name-error` : undefined}
            className="h-11 px-4"
          />
          {/* Its line is kept, so nothing moves as the error comes and goes; the others do the same. */}
          <div className="min-h-5">
            <FieldError id={`${id}-name-error`} message={errors.name} />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-email`}>{t.comments.form.email}</Label>
          <Input
            id={`${id}-email`}
            name="author_email"
            type="email"
            autoComplete="email"
            required
            maxLength={255}
            value={form.data.author_email}
            onChange={(event) => write('author_email', event.target.value)}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? `${id}-email-error` : `${id}-email-hint`}
            className="h-11 px-4"
          />
          {/* In one place, the longer of the two deciding its height. */}
          <div className="grid *:col-start-1 *:row-start-1">
            <p
              id={`${id}-email-hint`}
              className={cn('text-muted-foreground text-xs leading-5', errors.email && 'invisible')}
            >
              {t.comments.form.emailHint}
            </p>
            <FieldError id={`${id}-email-error`} message={errors.email} />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <Label htmlFor={`${id}-body`}>{t.comments.form.body}</Label>
          <span
            className={cn(
              'text-xs font-medium tabular-nums',
              form.data.body.length > MAX_LENGTH ? 'text-destructive' : 'text-muted-foreground',
            )}
            aria-hidden="true"
          >
            {t.comments.form.characters(form.data.body.length, MAX_LENGTH)}
          </span>
        </div>
        <Textarea
          ref={field}
          id={`${id}-body`}
          name="body"
          dir="auto"
          required
          rows={parent ? 3 : 5}
          minLength={2}
          maxLength={MAX_LENGTH}
          placeholder={t.comments.form.bodyPlaceholder}
          value={form.data.body}
          onChange={(event) => write('body', event.target.value)}
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={errors.body ? `${id}-body-error` : undefined}
          className="min-h-24 resize-y rounded-lg px-4 py-3 leading-6"
        />
        {/* On a phone a second line goes into the space under it. */}
        <div className="min-h-5 max-sm:mb-[calc(-1.25rem)] max-sm:min-h-10">
          <FieldError id={`${id}-body-error`} message={errors.body} />
        </div>
      </div>

      {errors.form && (
        <p
          key={refusals}
          role="alert"
          className="border-destructive/40 bg-destructive/5 text-destructive rounded-lg border px-4 py-3 text-sm"
        >
          {errors.form}
        </p>
      )}

      <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground max-w-md text-xs leading-5">{notice}</p>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {onCancel && (
            <Button type="button" variant="ghost" size="lg" onClick={onCancel}>
              {t.comments.cancel}
            </Button>
          )}
          <Button
            type="submit"
            size="lg"
            // Not disabled, which would drop the keyboard focus; submit() ignores a second press.
            aria-disabled={form.processing}
            className="aria-disabled:cursor-wait"
          >
            {form.processing ? t.comments.form.sending : parent ? t.comments.form.submitReply : t.comments.form.submit}
            <Send data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* Comments                                                                   */
/* -------------------------------------------------------------------------- */

export default function Comments({ comments, post }: { comments: PostComment[]; post: PostRef }) {
  const t = useMessages();
  const hydrated = useHydrated();
  const { typed } = usePage().props;
  // A refused reply that the page brought back (use-early-form.ts) opens where it was written.
  const [restored] = useState(() =>
    hydrated ? null : (comments.find(({ id }) => String(id) === typed?.parent_id)?.id ?? null),
  );
  const [replyingTo, setReplyingTo] = useState(restored);
  const draft = useRef<Draft | null>(null);
  const [orphan, setOrphan] = useState<Draft | null>(null);
  const keepDraft = useCallback((next: Draft) => {
    draft.current = next;
  }, []);
  const total = countAll(comments);

  // The comment was deleted while the reply was being written, and its form went with it.
  useEffect(() => {
    if (replyingTo === null || comments.some(({ id }) => id === replyingTo)) return;
    setReplyingTo(null);
    if (draft.current?.body.trim()) setOrphan(draft.current);
  }, [comments, replyingTo]);

  return (
    <section id="comments" aria-labelledby="comments-title" className="scroll-mt-24">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="comments-title" className="text-2xl/[1.3] font-medium tracking-[-0.02em]">
            {t.comments.title}
          </h2>
        </div>
        {total > 0 && (
          <p className="text-muted-foreground text-xs font-medium tabular-nums">{t.comments.count(total)}</p>
        )}
      </header>

      {comments.length === 0 ? (
        <div className="border-border p-gutter mt-8 rounded-xl border border-dashed text-center md:p-8">
          <MessageSquare className="text-muted-foreground mx-auto size-5" aria-hidden="true" />
          <p className="mt-8 font-medium">{t.comments.emptyTitle}</p>
          <p className="text-muted-foreground mt-2 text-sm">{t.comments.emptyText}</p>
        </div>
      ) : (
        <ol role="list" className="divide-border border-border mt-8 divide-y border-y">
          {comments.map((comment) => (
            <li key={comment.id} className="py-8">
              <CommentItem
                comment={comment}
                post={post}
                replyingTo={replyingTo}
                onReply={setReplyingTo}
                onDraft={keepDraft}
              />
            </li>
          ))}
        </ol>
      )}

      <div className="border-border bg-muted/40 p-gutter relative mt-12 rounded-xl border md:p-8 dark:bg-white/[0.02]">
        <CommentForm post={post} restores={restored === null} orphan={orphan} />
      </div>
    </section>
  );
}
