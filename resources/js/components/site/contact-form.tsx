import { cell, CellLabel, Cells } from '@/components/site/cells';
import { HomeSection } from '@/components/site/home/section';
import { StatusDot } from '@/components/site/status-dot';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EMAIL } from '@/content/profile';
import { useMessages, useRoutes } from '@/i18n';
import { useLegalTitles } from '@/i18n/legal/titles';
import { cn } from '@/lib/utils';
import { Link, router, useForm } from '@inertiajs/react';
import { WhatsApp as WhatsAppIcon } from '@/components/shared/icons/brands';
import { ArrowRight, Send } from 'lucide-react';
import { Fragment, useEffect, useId, useRef, useState } from 'react';

/*
 * The contact form on /contact: a topic, a name, an address to answer and the message. It is
 * mailed to the owner and not stored (App\Http\Controllers\Site\ContactController), so a sent
 * form turns into a note. Beside it, when a number is set on the server, a WhatsApp button.
 */

/** Keep in step with ContactController::TOPICS. */
const TOPICS = ['web', 'mobile', 'game', 'desktop', 'other'] as const;

type Topic = (typeof TOPICS)[number];

/** Keep in step with ContactController::MAX_LENGTH and its `min:10`. */
const MIN_LENGTH = 10;
const MAX_LENGTH = 5000;

/** Keep in step with ContactController::HONEYPOT; meaningless on purpose, see comments.tsx. */
const HONEYPOT = 'hp_field';

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} className="text-destructive mt-1.5 text-xs">
      {message}
    </p>
  );
}

/** "Details in the {privacy}" with the policy linked. */
function Notice() {
  const t = useMessages();
  const routes = useRoutes();
  const legal = useLegalTitles();

  return t.contact.form.notice.split(/(\{privacy\})/).map((part, index) => (
    <Fragment key={index}>
      {part === '{privacy}' ? (
        <Link
          href={routes.privacy().url}
          className={cn(
            'text-foreground decoration-border hover:decoration-foreground underline underline-offset-4',
            focusRing,
          )}
        >
          {legal.privacy}
        </Link>
      ) : (
        part
      )}
    </Fragment>
  ));
}

function Sent({ onAgain }: { onAgain: () => void }) {
  const copy = useMessages().contact.form;
  const ref = useRef<HTMLDivElement>(null);

  // The form is taller than this note, so the page shrinks under the visitor; bring it into view.
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);

  return (
    <div
      ref={ref}
      role="status"
      className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 scroll-mt-28 scroll-mb-8"
    >
      <p className="flex items-center gap-2 text-lg font-medium tracking-[-0.015em]">
        <StatusDot />
        {copy.sentTitle}
      </p>
      <p className="text-muted-foreground mt-2 text-sm/6">{copy.sentText}</p>
      <Button type="button" variant="outline" onClick={onAgain} className="mt-6">
        {copy.again}
        <ArrowRight aria-hidden="true" />
      </Button>
    </div>
  );
}

/** `source`: the platform a welcome page's visitor came from (pages/site/welcome.tsx), sent along. */
function Form({ source }: { source?: string }) {
  const t = useMessages();
  const copy = t.contact.form;
  const routes = useRoutes();
  const id = useId();
  const [sent, setSent] = useState(false);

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

  // The server's messages are not localized; every error is worded here instead.
  const formError = (form.errors as Record<string, string | undefined>).form;
  const errors = {
    topic: form.errors.topic && copy.errors.topic,
    name: form.errors.name && copy.errors.name,
    email: form.errors.email && copy.errors.email,
    message: form.errors.message && copy.errors.message(MIN_LENGTH, MAX_LENGTH),
    form:
      formError === 'throttled'
        ? copy.errors.throttled
        : formError === 'failed'
          ? copy.errors.failed(EMAIL)
          : undefined,
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    form.post(routes.contactStore().url, {
      preserveScroll: true,
      onSuccess: () => {
        form.reset();
        setSent(true);
      },
    });
  };

  if (sent) return <Sent onAgain={() => setSent(false)} />;

  return (
    <form onSubmit={submit} aria-label={copy.title} noValidate className="flex flex-col gap-6">
      {/* Honeypot: off-screen, out of the tab order and opted out of autofill, so only bots fill it in. */}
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

      {/* Native radios, drawn as chips: arrow keys move between them as usual. */}
      <fieldset aria-describedby={errors.topic ? `${id}-topic-error` : undefined}>
        <legend className="text-sm font-medium">{copy.topic}</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {TOPICS.map((topic) => (
            <label key={topic} className="relative">
              <input
                type="radio"
                name="topic"
                value={topic}
                checked={form.data.topic === topic}
                onChange={() => form.setData('topic', topic)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'border-border hover:border-foreground/40 flex h-9 cursor-pointer items-center border px-3.5 text-sm font-medium transition-colors',
                  'peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background',
                  'peer-focus-visible:ring-ring peer-focus-visible:ring-offset-background peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2',
                )}
              >
                {copy.topics[topic]}
              </span>
            </label>
          ))}
        </div>
        <FieldError id={`${id}-topic-error`} message={errors.topic} />
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor={`${id}-name`}>{copy.name}</Label>
          <Input
            id={`${id}-name`}
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={80}
            value={form.data.name}
            onChange={(event) => form.setData('name', event.target.value)}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? `${id}-name-error` : undefined}
            className="mt-2 h-10"
          />
          <FieldError id={`${id}-name-error`} message={errors.name} />
        </div>

        <div>
          <Label htmlFor={`${id}-email`}>{copy.email}</Label>
          <Input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={255}
            value={form.data.email}
            onChange={(event) => form.setData('email', event.target.value)}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={cn(`${id}-email-hint`, errors.email && `${id}-email-error`)}
            className="mt-2 h-10"
          />
          <p id={`${id}-email-hint`} className="text-muted-foreground mt-1.5 text-xs leading-5">
            {copy.emailHint}
          </p>
          <FieldError id={`${id}-email-error`} message={errors.email} />
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-4">
          <Label htmlFor={`${id}-message`}>{copy.message}</Label>
          <span
            className={cn(
              'text-[0.6875rem] font-medium tabular-nums',
              form.data.message.length > MAX_LENGTH ? 'text-destructive' : 'text-muted-foreground',
            )}
            aria-hidden="true"
          >
            {copy.characters(form.data.message.length, MAX_LENGTH)}
          </span>
        </div>
        <Textarea
          id={`${id}-message`}
          name="message"
          required
          rows={6}
          maxLength={MAX_LENGTH}
          placeholder={copy.messagePlaceholder}
          value={form.data.message}
          onChange={(event) => form.setData('message', event.target.value)}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? `${id}-message-error` : undefined}
          className="mt-2 min-h-32 resize-y py-2.5 leading-6"
        />
        <FieldError id={`${id}-message-error`} message={errors.message} />
      </div>

      {errors.form && (
        <p role="alert" className="border-destructive/40 bg-destructive/5 text-destructive border px-3 py-2 text-sm">
          {errors.form}
        </p>
      )}

      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground max-w-md text-xs leading-5">
          <Notice />
        </p>
        <Button type="submit" size="lg" disabled={form.processing} className="shrink-0 disabled:cursor-wait">
          {form.processing ? copy.sending : copy.submit}
          <Send aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}

/**
 * The button posts to the server, which answers with the wa.me link (an Inertia location
 * visit): the number never appears in the page for a scraper to collect.
 */
function WhatsApp() {
  const copy = useMessages().contact.form;
  const routes = useRoutes();
  const [opening, setOpening] = useState(false);

  return (
    <div className={cn(cell, 'flex flex-col gap-6')}>
      <CellLabel>{copy.whatsappLabel}</CellLabel>
      <p className="text-muted-foreground text-sm/6 text-pretty">{copy.whatsappText}</p>
      <Button
        type="button"
        size="lg"
        disabled={opening}
        // WhatsApp's own green, with dark text: white on it is too faint to read.
        className="mt-auto self-start bg-[#25D366] text-[#0b141a] hover:bg-[#25D366]/85 disabled:cursor-wait"
        onClick={() =>
          router.post(
            routes.contactWhatsapp().url,
            {},
            { onStart: () => setOpening(true), onFinish: () => setOpening(false) },
          )
        }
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
        <div className={cn(cell, whatsapp && 'lg:col-span-2')}>
          <Form source={source} />
        </div>
        {whatsapp && <WhatsApp />}
      </Cells>
    </HomeSection>
  );
}
