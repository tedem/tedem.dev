import { cell, CellLabel, Cells } from '@/components/site/cells';
import { HomeSection } from '@/components/site/home/section';
import { LegalLink } from '@/components/site/legal-link';
import {
  fieldBox,
  Flight,
  letterColors,
  LetterField,
  LetterLight,
  Progress,
  RoomRing,
  Stamp,
  CheckMark,
  TOPIC_LOOKS,
  type Topic,
} from '@/components/site/contact-letter';
import { Button } from '@/ui/button';
import { EMAIL } from '@/content/profile';
import { useEarlyForm } from '@/hooks/use-early-form';
import { useMessages, useRoutes } from '@/i18n';
import { launchConfetti } from '@/lib/confetti';
import { EMAIL_SHAPE } from '@/lib/email';
import { playSound } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import { router, useForm } from '@inertiajs/react';
import { WhatsApp as WhatsAppIcon } from '@/components/shared/icons/brands';
import { ArrowRight, AtSign, CircleAlert, Plus, RotateCw, Send, UserRound } from 'lucide-react';
import { Fragment, type ReactNode, useEffect, useId, useRef, useState } from 'react';

/*
 * The contact form on /contact: a topic, a name, an address to answer, and the message. It's
 * mailed to the owner and not stored (App\Http\Controllers\Site\ContactController), so a sent
 * form turns into a note. It's set as a letter (contact-letter.tsx): The topic gives it its
 * color and stamp, every part filled in lights it up, and once sent it folds into a paper
 * plane. Beside it, when a number is set on the server, a WhatsApp button.
 * /contact lays out `Form` and `WhatsApp` itself; the default export is the section the
 * welcome pages use.
 */

/** Keep in step with ContactController::TOPICS. */
const TOPICS = ['web', 'mobile', 'game', 'desktop', 'cad', 'other'] as const satisfies readonly Topic[];

/** Keep in step with ContactController::MAX_LENGTH and its `min:10`. */
const MIN_LENGTH = 10;
const MAX_LENGTH = 5000;

/** Something was written, but not yet what the server takes. Empty fields wait for sending. */
function isUnfinished(field: 'email' | 'message', value: string, starters: readonly Starter[]) {
  const text = value.trim();

  return (
    text !== '' &&
    (field === 'email' ? !EMAIL_SHAPE.test(text) : text.length < MIN_LENGTH || isOnlyStarted(text, starters))
  );
}

type Starter = { line: string };

/** Lines were begun with the buttons under the message, and nothing was added to them. */
function isOnlyStarted(value: string, starters: readonly Starter[]) {
  const lines = value.split('\n').map((line) => line.trim());

  return (
    lines.some((line) => line !== '') &&
    lines.every((line) => line === '' || starters.some((starter) => starter.line.trim() === line))
  );
}

/**
 * Keeps the focus where it is while a button is pressed. Leaving a field can put an error under
 * it, which would move the button away between the press and the release.
 */
const keepFocus = (event: React.MouseEvent) => event.preventDefault();

/** Milliseconds the letter takes to fold (`letter-fold` in app.css). */
const FOLD = 900;

/** Keep in step with ContactController::HONEYPOT; meaningless on purpose, see comments.tsx. */
const HONEYPOT = 'hp_field';

/** What the card around the form needs for its light. Clip, not hidden: A hidden overflow can still
 * be scrolled, and moving the focus to a field would push the letter out of its card. */
export const letterCard = 'relative isolate overflow-clip';

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} className="text-destructive mt-2 flex gap-1.5 px-4 text-xs leading-5 font-medium">
      <CircleAlert className="mt-1 size-3 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

/** "Details in the {privacy}" with the policy linked. */
function Notice() {
  const t = useMessages();

  return t.contact.form.notice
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

/** What is left when the letter has gone: as tall as the form was, so the page doesn't jump. */
function Sent({ name, height, onAgain }: { name: string; height: number; onAgain: () => void }) {
  const copy = useMessages().contact.form;
  const ref = useRef<HTMLDivElement>(null);
  const thanks = useRef<HTMLParagraphElement>(null);

  // The form had the focus, and it's gone: The thanks take it, which also reads them out.
  useEffect(() => {
    thanks.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  const rise =
    'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 fill-mode-both duration-700';

  return (
    <div ref={ref} style={{ minHeight: height }} className="flex scroll-mt-28 scroll-mb-8 flex-col">
      <Flight>
        <p
          ref={thanks}
          tabIndex={-1}
          className={cn(
            rise,
            'text-[min(2rem,9.5vw)]/tight font-medium tracking-[-0.035em] text-balance wrap-anywhere delay-500 outline-none md:text-[2.5rem]/tight',
          )}
        >
          {copy.sentThanks(name)}
        </p>
        <p className={cn(rise, 'text-muted-foreground text-base/7 text-pretty delay-700')}>
          {copy.sentTitle} {copy.sentText}
        </p>
        {/* The entrance is on a box around it: Its delay would hold back the button's own transitions, too. */}
        <div className={cn(rise, 'mt-2 delay-900')}>
          <Button type="button" variant="outline" size="lg" onClick={onAgain}>
            {copy.again}
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      </Flight>
    </div>
  );
}

const asTopic = (value: string | undefined): Topic | '' => TOPICS.find((topic) => topic === value) ?? '';

/** `source`: the platform a welcome page's visitor came from (pages/site/welcome.tsx), sent along. The
 * card it stands in must be positioned, isolated, and clip, as its light fills it (`letterCard`);
 * `children` are what the letter opens with, beside the stamp. */
export function Form({ source, children }: { source?: string; children?: ReactNode }) {
  const t = useMessages();
  const copy = t.contact.form;
  const routes = useRoutes();
  const id = useId();
  const [height, setHeight] = useState(0);
  const [refusals, setRefusals] = useState(0);
  // Fields left with something in them that isn't right yet; said so until it is.
  const [unfinished, setUnfinished] = useState({ email: false, message: false });
  // The message didn't arrive, and not for something in it: no answer, or not one we know.
  const [trouble, setTrouble] = useState<'unreachable' | 'unexpected' | null>(null);
  const letter = useRef<HTMLFormElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const message = useRef<HTMLTextAreaElement>(null);
  const sender = useRef<HTMLButtonElement>(null);

  const form = useForm<{
    topic: Topic | '';
    name: string;
    email: string;
    message: string;
    source: string;
    [HONEYPOT]: string;
  }>({
    topic: '',
    source: source ?? '',
    name: '',
    email: '',
    message: '',
    [HONEYPOT]: '',
  });

  const early = useEarlyForm('contact', routes.contactStore().url, (typed, errors) => {
    form.setData((data) => ({
      ...data,
      topic: asTopic(typed.topic),
      name: typed.name ?? '',
      email: typed.email ?? '',
      message: typed.message ?? '',
    }));
    form.setError(errors as Partial<typeof form.errors>);
  });
  const [stage, setStage] = useState<'writing' | 'folding' | 'sent'>(early.sent ? 'sent' : 'writing');
  const [sent, setSent] = useState<{ name: string; topic: Topic | '' }>({
    name: early.sent?.name ?? '',
    topic: asTopic(early.sent?.topic),
  });

  // The server's messages aren't localized; every error is worded here instead.
  const formError = (form.errors as Record<string, string | undefined>).form;
  const errors = {
    topic: form.errors.topic && copy.errors.topic,
    name: form.errors.name && copy.errors.name,
    email: form.errors.email || unfinished.email ? copy.errors.email : undefined,
    message:
      form.errors.message || unfinished.message
        ? isOnlyStarted(form.data.message, copy.starters)
          ? copy.errors.started
          : copy.errors.message(MIN_LENGTH, MAX_LENGTH)
        : undefined,
    form: trouble
      ? trouble === 'unreachable'
        ? copy.errors.unreachable
        : copy.errors.unexpected(EMAIL)
      : formError === 'throttled'
        ? copy.errors.throttled
        : formError === 'failed'
          ? copy.errors.failed(EMAIL)
          : undefined,
  };

  const { topic, name, email, message: text } = form.data;
  const done = [
    topic !== '',
    name.trim() !== '',
    EMAIL_SHAPE.test(email.trim()),
    text.trim().length >= MIN_LENGTH && text.length <= MAX_LENGTH && !isOnlyStarted(text, copy.starters),
  ];
  const left = done.filter((part) => !part).length;
  const ready = left === 0;

  // A sound for the last part, as the postmark comes down.
  useEffect(() => {
    if (ready) playSound('thud');
  }, [ready]);

  // The button shakes its head again for every refusal after the first.
  useEffect(() => {
    const button = sender.current;
    if (!button || refusals < 2) return;
    button.style.animation = 'none';
    // Measuring makes the browser take the change in, so the animation starts anew.
    button.getBoundingClientRect();
    button.style.animation = '';
  }, [refusals]);

  // The letter folds, and once it has gone, the plane takes off.
  useEffect(() => {
    if (stage !== 'folding') return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(
      () => {
        // Not reset(): Once sent, Inertia takes what was sent for the form's defaults.
        form.setData({ topic: '', source: source ?? '', name: '', email: '', message: '', [HONEYPOT]: '' });
        setRefusals(0);
        setStage('sent');
        playSound('pop');
        launchConfetti();
      },
      still ? 0 : FOLD,
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Inertia's form is a new object each time.
  }, [stage]);

  /** Says what went wrong on the way. False keeps Inertia from showing the answer itself. */
  const fail = (what: 'unreachable' | 'unexpected') => {
    setTrouble(what);
    setRefusals((count) => count + 1);
    return false;
  };

  /** Shows what's wrong in the fields and leads to the first of them. */
  const refuse = () => {
    setTrouble(null);
    setUnfinished({
      email: isUnfinished('email', email, copy.starters),
      message: isUnfinished('message', text, copy.starters),
    });
    setRefusals((count) => count + 1);
    // Once the errors are on the page: the first field that needs another look.
    requestAnimationFrame(() =>
      letter.current
        ?.querySelector<HTMLElement>('fieldset[aria-invalid=true] input, [aria-invalid=true]:not(fieldset)')
        ?.focus({ preventScroll: false }),
    );
  };

  const send = () => {
    if (form.processing) return;

    // The server can't tell a line that was only begun from a message, so it's refused here.
    if (isOnlyStarted(text, copy.starters)) {
      if (topic === '') form.setError('topic', 'required');
      if (name.trim() === '') form.setError('name', 'required');
      if (email.trim() === '') form.setError('email', 'required');
      refuse();
      return;
    }

    form.post(routes.contactStore().url, {
      preserveScroll: true,
      onSuccess: () => {
        setTrouble(null);
        setSent({ name: name.trim(), topic });
        setHeight(letter.current?.offsetHeight ?? 0);
        setStage('folding');
      },
      onNetworkError: () => fail('unreachable'),
      onHttpException: () => fail('unexpected'),
      onError: refuse,
    });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    send();
  };

  /** Changes a field and takes back what was said about it, once it's right or empty. */
  const write = (field: 'topic' | 'name' | 'email' | 'message', value: string) => {
    form.setData(field, value);
    form.clearErrors(field);
    if ((field === 'email' || field === 'message') && !isUnfinished(field, value, copy.starters)) {
      setUnfinished((fields) => ({ ...fields, [field]: false }));
    }
  };

  /** Looks at a field as the visitor leaves it, never while it's being typed. */
  const leave = (field: 'email' | 'message', value: string) => {
    if (isUnfinished(field, value, copy.starters)) setUnfinished((fields) => ({ ...fields, [field]: true }));
  };

  /** Starts a line of the message, for those who don't know where to begin. */
  const begin = (line: string) => {
    write('message', text.trim() === '' ? line : `${text.trimEnd()}\n\n${line}`);
    playSound('tick');
    requestAnimationFrame(() => {
      const field = message.current;
      field?.focus();
      field?.setSelectionRange(field.value.length, field.value.length);
    });
  };

  /** The light under the pointer, measured from the card's corner. */
  const follow = (event: React.PointerEvent) => {
    const box = light.current?.getBoundingClientRect();
    if (!box || event.pointerType !== 'mouse') return;
    light.current?.style.setProperty('--x', `${event.clientX - box.left}px`);
    light.current?.style.setProperty('--y', `${event.clientY - box.top}px`);
  };

  if (stage === 'sent') {
    return (
      <div style={letterColors(sent.topic)} className="letter">
        <LetterLight progress={1} />
        <Sent
          name={sent.name}
          height={height}
          onAgain={() => {
            setStage('writing');
            requestAnimationFrame(() => letter.current?.querySelector<HTMLElement>('[type=radio]')?.focus());
          }}
        />
      </div>
    );
  }

  return (
    <div style={letterColors(topic)} className="letter" onPointerMove={follow}>
      <LetterLight ref={light} progress={(done.length - left) / done.length} />
      <form
        ref={letter}
        onSubmit={submit}
        method="post"
        action={routes.contactStore().url}
        aria-label={copy.title}
        noValidate={early.hydrated}
        inert={stage === 'folding'}
        className={cn(
          'flex flex-col gap-6',
          stage === 'folding' && 'motion-safe:animate-[letter-fold_900ms_cubic-bezier(0.5,0,0.5,1)_both]',
        )}
      >
        {children && (
          <div className="flex items-start justify-between gap-6">
            <div className="min-w-0">{children}</div>
            <Stamp topic={topic} ready={ready} />
          </div>
        )}

        {source && <input type="hidden" name="source" value={source} />}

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

        {/* Native radios, drawn as chips: Arrow keys move between them as usual. */}
        <fieldset
          role="radiogroup"
          aria-invalid={errors.topic ? true : undefined}
          aria-describedby={errors.topic ? `${id}-topic-error` : undefined}
          className="group/topics"
        >
          <legend className="text-sm font-medium">{copy.topic}</legend>
          {/* One row only where the card itself is wide enough for every name; the page's width doesn't
              tell, as the card shares it with the column beside it from lg. */}
          <div className="@container mt-2">
            <div className="grid grid-cols-2 gap-2 @lg:grid-cols-3 @2xl:grid-cols-6">
              {TOPICS.map((option) => {
                const { icon: Icon } = TOPIC_LOOKS[option];

                return (
                  <label key={option} style={letterColors(option)} className="group/topic relative cursor-pointer">
                    <input
                      type="radio"
                      name="topic"
                      value={option}
                      required
                      checked={topic === option}
                      onChange={() => {
                        write('topic', option);
                        playSound('click');
                      }}
                      className="peer sr-only"
                    />
                    <span
                      className={cn(
                        'border-field bg-background/50 relative isolate flex h-24 flex-col justify-between overflow-hidden rounded-lg border p-3 text-sm/tight font-medium transition-[border-color,box-shadow,translate,scale,color] duration-300',
                        'before:absolute before:inset-0 before:-z-10 before:bg-linear-to-br before:from-(--tint-deep) before:to-[color-mix(in_oklab,var(--tint-deep)_72%,var(--tint))] before:opacity-0 before:transition-opacity before:duration-300',
                        'group-hover/topic:border-(--tint) group-hover/topic:shadow-[0_14px_30px_-14px_var(--tint)] motion-safe:group-hover/topic:-translate-y-1',
                        'group-active/topic:border-(--tint) motion-safe:group-active/topic:scale-97',
                        'peer-checked:border-transparent peer-checked:text-white peer-checked:shadow-[0_16px_36px_-14px_var(--tint)] peer-checked:before:opacity-100',
                        'group-aria-invalid/topics:border-destructive',
                        'peer-focus-visible:ring-ring peer-focus-visible:ring-offset-background peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2',
                      )}
                    >
                      <Icon
                        key={String(topic === option)}
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className={cn(
                          'size-5 transition-[scale,rotate] duration-300 motion-safe:group-hover/topic:scale-110 motion-safe:group-hover/topic:-rotate-6',
                          topic === option && 'motion-safe:animate-[topic-pop_500ms_ease-out]',
                        )}
                      />
                      {copy.topics[option]}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <FieldError id={`${id}-topic-error`} message={errors.topic} />
        </fieldset>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <LetterField
              id={`${id}-name`}
              label={copy.name}
              icon={UserRound}
              valid={done[1]}
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={80}
              value={name}
              onChange={(event) => write('name', event.target.value)}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? `${id}-name-error` : undefined}
            />
            <FieldError id={`${id}-name-error`} message={errors.name} />
          </div>

          <div>
            <LetterField
              id={`${id}-email`}
              label={copy.email}
              icon={AtSign}
              valid={done[2]}
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={255}
              value={email}
              onChange={(event) => write('email', event.target.value)}
              onBlur={(event) => leave('email', event.target.value)}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? `${id}-email-error` : `${id}-email-hint`}
            />
            {/* One in the other's place, so the page stays still as the error comes and goes. */}
            {/* Room for two lines where the fields are narrow, so the longer error moves nothing. */}
            <div aria-live="polite" className="lg:max-xl:min-h-12">
              {errors.email ? (
                <FieldError id={`${id}-email-error`} message={errors.email} />
              ) : (
                <p id={`${id}-email-hint`} className="text-muted-foreground mt-2 px-4 text-xs leading-5">
                  {copy.emailHint}
                </p>
              )}
            </div>
          </div>
        </div>

        <div>
          <div className={fieldBox}>
            <div className="flex items-center justify-between gap-4 px-4 pt-3">
              <label htmlFor={`${id}-message`} className="text-muted-foreground text-xs font-medium">
                {copy.message}
              </label>
              <CheckMark shown={done[3]} />
            </div>
            <textarea
              ref={message}
              id={`${id}-message`}
              name="message"
              dir="auto"
              required
              rows={6}
              minLength={MIN_LENGTH}
              maxLength={MAX_LENGTH}
              placeholder={copy.messagePlaceholder}
              value={text}
              onChange={(event) => write('message', event.target.value)}
              onBlur={(event) => leave('message', event.target.value)}
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={errors.message ? `${id}-message-error` : undefined}
              className="placeholder:text-muted-foreground field-text block field-sizing-content max-h-120 min-h-36 w-full resize-none bg-transparent px-4 pt-1.5 pb-3 leading-7 outline-none"
            />
            <div className="border-border flex flex-wrap items-center gap-x-4 gap-y-2 border-t p-3">
              <ul
                role="list"
                className="flex flex-1 flex-wrap gap-2 max-sm:basis-full"
                aria-label={t.contact.page.includeLabel}
              >
                {copy.starters.map(({ label, line }) => (
                  <li key={label}>
                    <button
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => begin(line)}
                      className={cn(
                        'bg-foreground/[0.06] hover:bg-foreground/[0.12] active:bg-foreground/20 chip touch-hit min-h-8 transition-colors',
                        focusRing,
                      )}
                    >
                      <Plus className="size-3" aria-hidden="true" />
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
              <span
                className={cn(
                  'ml-auto flex items-center gap-1.5 text-xs font-medium tabular-nums',
                  text.length > MAX_LENGTH ? 'text-destructive' : 'text-muted-foreground',
                )}
                aria-hidden="true"
              >
                {copy.characters(text.length, MAX_LENGTH)}
                <RoomRing used={text.length / MAX_LENGTH} />
              </span>
            </div>
          </div>
          <div aria-live="polite">
            <FieldError id={`${id}-message-error`} message={errors.message} />
          </div>
        </div>

        {errors.form && (
          <div className="border-destructive/40 bg-destructive/5 p-gutter flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border text-sm/6">
            {/* The key has it read out again when another try ends the same way. */}
            <p key={refusals} role="alert" className="flex min-w-0 flex-[1_1_16rem] gap-2">
              <CircleAlert className="text-destructive mt-1 size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 text-pretty">{errors.form}</span>
            </p>
            {trouble && (
              <Button type="button" variant="outline" aria-disabled={form.processing} onClick={send}>
                <RotateCw
                  className={cn(form.processing && 'motion-safe:animate-spin')}
                  data-icon="inline-start"
                  aria-hidden="true"
                />
                {form.processing ? copy.sending : copy.errors.retry}
              </Button>
            )}
          </div>
        )}

        <div className="flex flex-col gap-6">
          <Progress done={done} text={ready ? copy.ready : copy.left(left)} />
          <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground max-w-md text-xs leading-5">
              <Notice />
            </p>
            {/* Shakes its head once for every refusal. */}
            <button
              ref={sender}
              type="submit"
              // Not disabled, which would drop the keyboard focus; send() ignores a second press.
              aria-disabled={form.processing}
              onMouseDown={keepFocus}
              className={cn(
                'letter-send group/send relative isolate flex h-12 shrink-0 items-center justify-center gap-3 overflow-hidden rounded-full px-8 text-base font-semibold tracking-[-0.01em] text-white transition-[scale,box-shadow] duration-300 active:duration-100 aria-disabled:cursor-wait motion-safe:hover:scale-103 motion-safe:active:scale-97 motion-reduce:active:opacity-80',
                refusals > 0 && 'motion-safe:animate-[letter-refuse_420ms_ease-in-out]',
                focusRing,
              )}
              data-ready={ready || undefined}
            >
              {form.processing ? copy.sending : copy.submit}
              <Send
                aria-hidden="true"
                className={cn(
                  'size-5 transition-[translate,rotate] duration-300 motion-safe:group-hover/send:translate-x-1 motion-safe:group-hover/send:-translate-y-1 motion-safe:group-hover/send:rotate-12',
                  form.processing && 'motion-safe:animate-[letter-hover_900ms_ease-in-out_infinite_alternate]',
                )}
              />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

/**
 * The button posts to the server, which answers with the wa.me link (an Inertia location
 * visit): The number never appears in the page for a scraper to collect.
 */
export function WhatsApp({ className }: { className?: string }) {
  const copy = useMessages().contact.form;
  const routes = useRoutes();
  const [opening, setOpening] = useState(false);
  const [failures, setFailures] = useState(0);

  const fail = () => {
    setFailures((count) => count + 1);
    return false;
  };

  const open = () =>
    router.post(
      routes.contactWhatsapp().url,
      {},
      {
        onStart: () => setOpening(true),
        onFinish: () => setOpening(false),
        onSuccess: () => setFailures(0),
        onNetworkError: fail,
        onHttpException: fail,
      },
    );

  return (
    <div className={cn(cell, 'flex flex-col gap-6', className)}>
      <CellLabel>{copy.whatsappLabel}</CellLabel>
      <p className="text-muted-foreground mt-2 text-sm/6 text-pretty">{copy.whatsappText}</p>
      {failures > 0 && (
        <p key={failures} role="alert" className="text-destructive flex gap-2 text-sm/6 text-pretty">
          <CircleAlert className="mt-1 size-4 shrink-0" aria-hidden="true" />
          {copy.errors.whatsapp}
        </p>
      )}
      <Button
        type="button"
        size="lg"
        disabled={opening}
        // WhatsApp's own green, with dark text: White on it is too faint to read.
        className="mt-auto self-start bg-[#25D366] text-[#0b141a] hover:bg-[#25D366]/85 disabled:cursor-wait"
        onClick={open}
      >
        <WhatsAppIcon data-icon="inline-start" className="size-4" />
        {copy.whatsapp}
      </Button>
    </div>
  );
}

export default function ContactForm({ whatsapp, source }: { whatsapp: boolean; source?: string }) {
  const copy = useMessages().contact.form;

  return (
    <HomeSection id="message" eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <Cells columns={whatsapp ? 3 : 1} from="lg">
        <div className={cn(cell, letterCard, whatsapp && 'lg:col-span-2')}>
          <Form source={source} />
        </div>
        {whatsapp && <WhatsApp />}
      </Cells>
    </HomeSection>
  );
}
