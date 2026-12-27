import { NOTE_COLORS, NOTE_LOOKS } from '@/components/site/ask/jar';
import { FieldError } from '@/components/site/contact-form';
import { fieldBox, LetterField, LetterLight, RoomRing } from '@/components/site/contact-letter';
import { LegalLink } from '@/components/site/legal-link';
import { sectionTitle } from '@/components/site/section-header';
import { Button } from '@/ui/button';
import { Checkbox } from '@/ui/checkbox';
import { useEarlyForm } from '@/hooks/use-early-form';
import { useMessages, useRoutes } from '@/i18n';
import { launchConfetti } from '@/lib/confetti';
import { EMAIL_SHAPE } from '@/lib/email';
import { playSound } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import type { NoteColor } from '@/types';
import { useForm } from '@inertiajs/react';
import { ArrowRight, AtSign, CircleAlert, Lightbulb, Send, UserRound } from 'lucide-react';
import { Fragment, type Ref, useEffect, useId, useImperativeHandle, useRef, useState } from 'react';

/*
 * The note on /ask: a question on paper of a chosen color, and nothing else that must be filled
 * in. A name and an email address are optional; only an answer that isn't published needs the
 * address. The server keeps it for the owner to answer (App\Http\Controllers\Site\QuestionController).
 * Sent, the note folds up, the jar beside it catches it (jar.tsx), and a thank-you takes its place.
 */

/** Keep these in step with App\Models\Question. */
const MIN_LENGTH = 5;
const MAX_LENGTH = 500;

/** Keep in step with QuestionController::HONEYPOT; meaningless on purpose, see comments.tsx. */
const HONEYPOT = 'hp_field';

/** Milliseconds the note takes to fold (`letter-fold` in app.css). */
const FOLD = 900;

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** What the jar can ask of the note: to take an idea, unless there are words of one's own on it. */
export type AskFormHandle = { suggest: () => void };

/** "What I keep is in the {privacy}" with the policy linked. */
function Notice({ text }: { text: string }) {
  return text
    .split(/(\{privacy\})/)
    .map((part, index) => (
      <Fragment key={index}>
        {part === '{privacy}' ? (
          <LegalLink
            page="privacy"
            className={cn(
              'text-foreground decoration-border hover:decoration-foreground active:decoration-foreground underline underline-offset-4',
              focusRing,
            )}
          />
        ) : (
          part
        )}
      </Fragment>
    ));
}

type SentNote = { name: string; way: 'page' | 'email' | 'private' };

const noteFor = (name: string, email: string, isPrivate: boolean): SentNote => ({
  name: name.trim(),
  way: isPrivate ? 'private' : email.trim() === '' ? 'page' : 'email',
});

/** What is left when the note is in the jar; from lg as tall as the form was, so nothing jumps. */
function Sent({ note, height, onAgain }: { note: SentNote; height: number; onAgain: () => void }) {
  const copy = useMessages().ask.sent;
  const box = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  // The form had the focus, and it's gone: The thanks take it, which also reads them out. On a
  // phone the jar is under them, so they go to the top and both are seen.
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 64rem)').matches;
    title.current?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: wide ? 'nearest' : 'start' });
  }, []);

  const rise =
    'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 fill-mode-both duration-700';

  return (
    <div
      ref={box}
      style={{ '--height': `${height}px` } as React.CSSProperties}
      className="flex scroll-mt-28 flex-col items-start justify-center gap-4 lg:min-h-(--height)"
    >
      <h2 ref={title} tabIndex={-1} className={cn(rise, sectionTitle, 'wrap-anywhere outline-none')}>
        {copy.title(note.name)}
      </h2>
      <p className={cn(rise, 'text-muted-foreground text-lead max-w-md text-pretty delay-150')}>
        {copy.text} {copy[note.way]}
      </p>
      {/* The entrance is on a box around it: Its delay would hold back the button's own transitions, too. */}
      <div className={cn(rise, 'mt-2 delay-300')}>
        <Button type="button" variant="outline" size="lg" onClick={onAgain}>
          {copy.again}
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export function AskForm({
  color,
  onColor,
  onIdea,
  onSent,
  ref,
}: {
  color: NoteColor;
  onColor: (color: NoteColor) => void;
  /** An idea was taken from the jar. */
  onIdea: () => void;
  /** The note has folded and is on its way into the jar. */
  onSent: (color: NoteColor) => void;
  ref?: Ref<AskFormHandle>;
}) {
  const copy = useMessages().ask.form;
  const routes = useRoutes();
  const id = useId();
  const [height, setHeight] = useState(0);
  const [refusals, setRefusals] = useState(0);
  const [trouble, setTrouble] = useState<'unreachable' | 'unexpected' | null>(null);
  const paper = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  const form = useForm<{
    body: string;
    name: string;
    email: string;
    is_private: boolean;
    [HONEYPOT]: string;
  }>({ body: '', name: '', email: '', is_private: false, [HONEYPOT]: '' });

  const early = useEarlyForm('question', routes.askStore().url, (typed, errors) => {
    form.setData((data) => ({
      ...data,
      body: typed.body ?? '',
      name: typed.name ?? '',
      email: typed.email ?? '',
      is_private: typed.is_private === '1',
    }));
    form.setError(errors as Partial<typeof form.errors>);
    const picked = NOTE_COLORS.find((option) => option === typed.color);
    if (picked) onColor(picked);
  });
  const [stage, setStage] = useState<'writing' | 'folding' | 'sent'>(early.sent ? 'sent' : 'writing');
  const [sent, setSent] = useState<SentNote>(() =>
    noteFor(early.sent?.name ?? '', early.sent?.email ?? '', early.sent?.is_private === '1'),
  );

  const { body, name, email, is_private: isPrivate } = form.data;
  const written = body.trim().length >= MIN_LENGTH;
  // A private answer needs the address, and one that's there has to be right.
  const reachable = email.trim() === '' ? !isPrivate : EMAIL_SHAPE.test(email.trim());
  const ready = written && reachable;
  // Nothing on the paper yet, or an idea nobody has touched: Another may take its place.
  const free = body.trim() === '' || copy.ideas.includes(body);

  // The server's messages aren't localized; every error is worded here instead.
  const formError = (form.errors as Record<string, string | undefined>).form;
  const errors = {
    body: form.errors.body && copy.errors.body(MIN_LENGTH, MAX_LENGTH),
    name: form.errors.name && copy.errors.name,
    email: form.errors.email && (email.trim() === '' ? copy.errors.emailPrivate : copy.errors.email),
    form: trouble ? copy.errors[trouble] : formError === 'throttled' ? copy.errors.throttled : undefined,
  };

  // The note folds, and once it's small enough, it falls into the jar.
  useEffect(() => {
    if (stage !== 'folding') return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(
      () => {
        // Not reset(): Once sent, Inertia takes what was sent for the form's defaults.
        form.setData({ body: '', name: '', email: '', is_private: false, [HONEYPOT]: '' });
        setStage('sent');
        onSent(color);
        launchConfetti();
      },
      still ? 0 : FOLD,
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Inertia's form is a new object each time.
  }, [stage]);

  const suggest = () => {
    if (free && stage === 'writing') {
      const others = copy.ideas.filter((idea) => idea !== body);
      form.setData('body', others[Math.floor(Math.random() * others.length)]);
      form.clearErrors('body');
      playSound('pop');
      onIdea();
    }

    requestAnimationFrame(() => {
      const text = field.current;
      text?.focus();
      text?.setSelectionRange(text.value.length, text.value.length);
    });
  };

  useImperativeHandle(ref, () => ({ suggest }));

  /** Says what went wrong on the way. False keeps Inertia from showing the answer itself. */
  const fail = (what: 'unreachable' | 'unexpected') => {
    setTrouble(what);
    setRefusals((count) => count + 1);
    return false;
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (form.processing) return;

    form.transform((data) => ({ ...data, color }));
    form.post(routes.askStore().url, {
      preserveScroll: true,
      onSuccess: () => {
        setTrouble(null);
        setSent(noteFor(name, email, isPrivate));
        setHeight(paper.current?.offsetHeight ?? 0);
        setStage('folding');
      },
      onNetworkError: () => fail('unreachable'),
      onHttpException: () => fail('unexpected'),
      onError: () => {
        setTrouble(null);
        setRefusals((count) => count + 1);
        // Once the errors are on the page: the first field that needs another look.
        requestAnimationFrame(() => paper.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());
      },
    });
  };

  /** Changes a field and takes back what was said about it. */
  const write = (key: 'body' | 'name' | 'email', value: string) => {
    form.setData(key, value);
    form.clearErrors(key);
  };

  if (stage === 'sent') {
    return (
      <>
        <LetterLight progress={1} />
        <Sent
          note={sent}
          height={height}
          onAgain={() => {
            setStage('writing');
            requestAnimationFrame(() => field.current?.focus());
          }}
        />
      </>
    );
  }

  return (
    <>
      <LetterLight progress={ready ? 1 : Math.min(0.9, body.trim().length / 40)} />
      <form
        ref={paper}
        onSubmit={submit}
        method="post"
        action={routes.askStore().url}
        aria-labelledby={`${id}-title`}
        noValidate={early.hydrated}
        inert={stage === 'folding'}
        className={cn(
          'flex flex-col gap-6',
          stage === 'folding' && 'motion-safe:animate-[letter-fold_900ms_cubic-bezier(0.5,0,0.5,1)_both]',
        )}
      >
        <h2 id={`${id}-title`} className={sectionTitle}>
          {copy.title}
        </h2>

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

        {/* The paper: the question set large, its color and an idea at the foot. */}
        <div>
          <div className={cn(fieldBox, 'ask-paper')}>
            <label htmlFor={`${id}-body`} className="text-muted-foreground block px-4 pt-4 text-xs font-medium">
              {copy.body}
            </label>
            <textarea
              ref={field}
              id={`${id}-body`}
              name="body"
              dir="auto"
              required
              rows={3}
              minLength={MIN_LENGTH}
              maxLength={MAX_LENGTH}
              placeholder={copy.placeholder}
              value={body}
              onChange={(event) => write('body', event.target.value)}
              aria-invalid={errors.body ? true : undefined}
              aria-describedby={errors.body ? `${id}-body-error` : undefined}
              className="placeholder:text-muted-foreground block field-sizing-content max-h-96 min-h-32 w-full resize-none bg-transparent px-4 pt-2 pb-4 text-2xl/8 font-medium tracking-[-0.02em] outline-none"
            />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 pt-0">
              {/* Native radios, drawn as dots of paper: Arrow keys move between them as usual. */}
              <fieldset>
                <legend className="sr-only">{copy.color}</legend>
                <div className="flex gap-3">
                  {NOTE_COLORS.map((option) => (
                    <label
                      key={option}
                      title={copy.colors[option]}
                      className="touch-hit relative flex size-8 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="color"
                        value={option}
                        checked={color === option}
                        onChange={() => {
                          onColor(option);
                          playSound('click');
                        }}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: NOTE_LOOKS[option].tint }}
                        className="peer-focus-visible:ring-ring peer-checked:border-foreground ring-offset-background active:border-foreground m-auto size-6 rounded-full border-2 border-transparent transition-[scale] duration-300 peer-checked:scale-125 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 motion-safe:hover:scale-110 motion-reduce:transition-none"
                      />
                      <span className="sr-only">{copy.colors[option]}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <button
                type="button"
                disabled={!free}
                onClick={suggest}
                className={cn(
                  'bg-foreground/[0.06] hover:bg-foreground/[0.12] active:bg-foreground/20 chip touch-hit min-h-8 transition-[background-color,opacity] disabled:opacity-40',
                  focusRing,
                )}
              >
                <Lightbulb className="size-3" aria-hidden="true" />
                {copy.idea}
              </button>

              <span
                className="text-muted-foreground ml-auto flex items-center gap-1.5 text-xs font-medium tabular-nums"
                aria-hidden="true"
              >
                {copy.characters(body.length, MAX_LENGTH)}
                <RoomRing used={body.length / MAX_LENGTH} />
              </span>
            </div>
          </div>
          <FieldError id={`${id}-body-error`} message={errors.body} />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <LetterField
              id={`${id}-name`}
              label={copy.name}
              icon={UserRound}
              valid={name.trim() !== ''}
              name="name"
              type="text"
              autoComplete="given-name"
              maxLength={80}
              value={name}
              onChange={(event) => write('name', event.target.value)}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? `${id}-name-error` : `${id}-name-hint`}
            />
            {errors.name ? (
              <FieldError id={`${id}-name-error`} message={errors.name} />
            ) : (
              <p id={`${id}-name-hint`} className="text-muted-foreground mt-2 px-4 text-xs leading-5">
                {copy.nameHint}
              </p>
            )}
          </div>

          <div>
            <LetterField
              id={`${id}-email`}
              label={isPrivate ? copy.emailPrivate : copy.email}
              icon={AtSign}
              valid={EMAIL_SHAPE.test(email.trim())}
              name="email"
              type="email"
              autoComplete="email"
              required={isPrivate}
              maxLength={255}
              value={email}
              onChange={(event) => write('email', event.target.value)}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? `${id}-email-error` : `${id}-email-hint`}
            />
            {errors.email ? (
              <FieldError id={`${id}-email-error`} message={errors.email} />
            ) : (
              <p id={`${id}-email-hint`} className="text-muted-foreground mt-2 px-4 text-xs leading-5">
                {copy.emailHint}
              </p>
            )}
          </div>
        </div>

        <div className="flex gap-3">
          {/* The box is drawn, not a field; this is what the browser sends for it. */}
          <input type="hidden" name="is_private" value={isPrivate ? '1' : '0'} />
          <Checkbox
            id={`${id}-private`}
            checked={isPrivate}
            onCheckedChange={(checked) => {
              form.setData('is_private', checked === true);
              form.clearErrors('email');
            }}
            aria-describedby={`${id}-private-hint`}
            className="mt-0.5 size-5"
          />
          <div>
            <label htmlFor={`${id}-private`} className="block cursor-pointer text-sm/6 font-medium">
              {copy.private}
            </label>
            <p id={`${id}-private-hint`} className="text-muted-foreground mt-0.5 text-xs leading-5">
              {copy.privateHint}
            </p>
          </div>
        </div>

        {errors.form && (
          <p
            key={refusals}
            role="alert"
            className="border-destructive/40 bg-destructive/5 p-gutter flex gap-2 rounded-lg border text-sm/6"
          >
            <CircleAlert className="text-destructive mt-1 size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 text-pretty">{errors.form}</span>
          </p>
        )}

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium">
              {ready
                ? copy.cheer.ready
                : written
                  ? copy.cheer.email
                  : body.trim() === ''
                    ? copy.cheer.empty
                    : copy.cheer.started}
            </p>
            <button
              type="submit"
              // Not disabled, which would drop the keyboard focus; submit() ignores a second press.
              aria-disabled={form.processing}
              className={cn(
                'letter-send group/send relative isolate flex h-12 shrink-0 items-center justify-center gap-3 overflow-hidden rounded-full px-8 text-base font-semibold tracking-[-0.01em] text-white transition-[scale,box-shadow] duration-300 active:duration-100 aria-disabled:cursor-wait motion-safe:hover:scale-103 motion-safe:active:scale-97 motion-reduce:active:opacity-80',
                focusRing,
              )}
              data-ready={ready || undefined}
            >
              {form.processing ? copy.sending : copy.submit}
              <Send
                aria-hidden="true"
                className="size-5 transition-[translate,rotate] duration-300 motion-safe:group-hover/send:translate-x-1 motion-safe:group-hover/send:-translate-y-1 motion-safe:group-hover/send:rotate-12"
              />
            </button>
          </div>
          <p className="text-muted-foreground max-w-xl text-xs leading-5 text-pretty">
            <Notice text={isPrivate ? copy.noticePrivate : copy.notice} />
          </p>
        </div>
      </form>
    </>
  );
}
