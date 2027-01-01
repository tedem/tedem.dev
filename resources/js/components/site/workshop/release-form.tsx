import { cell } from '@/components/site/cells';
import { LegalLink } from '@/components/site/legal-link';
import { FEATURED_PROJECTS, type FeaturedProjectKey } from '@/content/projects';
import { useEarlyForm } from '@/hooks/use-early-form';
import { useMessages, useRoutes } from '@/i18n';
import { launchConfetti } from '@/lib/confetti';
import { cn } from '@/lib/utils';
import { router, useForm, usePage } from '@inertiajs/react';
import { ArrowRight, CircleAlert } from 'lucide-react';
import { Fragment, type Ref, useEffect, useId, useRef, useState } from 'react';

/*
 * The form on /workshop: Pick a project, leave an address, confirm it with the link that comes by
 * email (App\Http\Controllers\Site\ConfirmReleaseController), and get one more when it's out. The
 * address is deleted right after that (App\Http\Controllers\Admin\AnnounceReleaseController).
 * The card is dark in both themes, so its colors are its own.
 */

/** Keep in step with Site\WorkshopController::HONEYPOT; meaningless on purpose, see comments.tsx. */
const HONEYPOT = 'hp_field';

const ring = 'outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 ring-offset-black';

const button = cn(
  'flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-medium text-neutral-950 transition-[scale] duration-300 active:duration-100 aria-disabled:cursor-wait aria-disabled:opacity-60 motion-safe:active:scale-97 motion-reduce:active:bg-neutral-300',
  ring,
);

type Flash = { confirm?: { project: string; url: string }; confirmed?: string };

/** "Details are in the {privacy}" with the policy linked. */
function Notice({ text }: { text: string }) {
  return text
    .split(/(\{privacy\})/)
    .map((part, index) => (
      <Fragment key={index}>
        {part === '{privacy}' ? (
          <LegalLink page="privacy" className={cn('rounded-sm text-white underline underline-offset-4', ring)} />
        ) : (
          part
        )}
      </Fragment>
    ));
}

export function ReleaseForm({
  upcoming,
  project,
  onProject,
  wide,
  ref: field,
}: {
  /** The projects that aren't out yet; never empty. */
  upcoming: readonly FeaturedProjectKey[];
  /** Null once the picked one is out: Another is the visitor's to choose. */
  project: FeaturedProjectKey | null;
  onProject: (project: FeaturedProjectKey | null) => void;
  /** Alone in its row: From lg the words stand beside the fields, so neither gets too long a line. */
  wide: boolean;
  /** The email field, for the projects on the road to lead to. */
  ref: Ref<HTMLInputElement>;
}) {
  const copy = useMessages().workshop.form;
  const routes = useRoutes();
  const id = useId();
  const [trouble, setTrouble] = useState<'unreachable' | 'unexpected' | null>(null);
  const [refusals, setRefusals] = useState(0);
  const root = useRef<HTMLFormElement>(null);
  const thanks = useRef<HTMLParagraphElement>(null);
  const form = useForm<{ email: string; [HONEYPOT]: string }>({ email: '', [HONEYPOT]: '' });

  const projects = FEATURED_PROJECTS.filter(({ key }) => upcoming.includes(key));
  const nameOf = (picked: string | null | undefined) => projects.find(({ key }) => key === picked)?.name ?? '';

  const answer = ({ confirmed }: Flash) =>
    confirmed === undefined ? null : confirmed ? copy.confirmed(nameOf(confirmed)) : copy.expired;

  const early = useEarlyForm('release', routes.workshopStore().url, (typed, errors) => {
    form.setData('email', typed.email ?? '');
    form.setError(errors as Partial<typeof form.errors>);
    if (typed.project) onProject(projects.find(({ key }) => key === typed.project)?.key ?? null);
  });
  /**
   * Back from the link in the email (Site\ConfirmReleaseController): first the project to confirm,
   * then the one that was, or "" for a link that's no good.
   */
  const flash = usePage().flash as Flash;
  const [asked, setAsked] = useState(flash.confirm ?? null);
  /** What became of the address. */
  const [note, setNote] = useState(
    () =>
      answer(flash) ??
      (flash.confirm ? copy.confirm(nameOf(flash.confirm.project)) : null) ??
      (early.sent && copy.sent(nameOf(early.sent.project))),
  );
  const [confirming, setConfirming] = useState(false);

  // The server's messages aren't localized; every error is worded here instead.
  const refused = form.errors as Record<string, string | undefined>;
  const error = trouble
    ? copy.errors[trouble]
    : refused.form === 'throttled'
      ? copy.errors.throttled
      : refused.form === 'full'
        ? copy.errors.full
        : refused.project
          ? copy.errors.project
          : refused.email && copy.errors.email;

  useEffect(() => {
    if (!note) return;
    thanks.current?.focus({ preventScroll: true });
    // Out of sight when the page opened anew with it; at the bottom edge, the phone's menu
    // would cover it.
    thanks.current?.scrollIntoView({ block: form.wasSuccessful ? 'nearest' : 'center' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each note
  }, [note]);

  /** Says what went wrong on the way. False keeps Inertia from showing the answer itself. */
  const fail = (what: 'unreachable' | 'unexpected') => {
    setTrouble(what);
    setRefusals((count) => count + 1);
    return false;
  };

  const confirm = (url: string) => {
    if (confirming) return;
    setTrouble(null);
    router.post(url, undefined, {
      preserveScroll: true,
      onStart: () => setConfirming(true),
      onFinish: () => setConfirming(false),
      onSuccess: (page) => {
        const outcome = page.flash as Flash;
        setAsked(null);
        setNote(answer(outcome));
        if (outcome.confirmed) {
          launchConfetti();
        }
      },
      onNetworkError: () => fail('unreachable'),
      onHttpException: () => fail('unexpected'),
    });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (form.processing) return;
    setTrouble(null);

    form.transform((data) => ({ ...data, project }));
    form.post(routes.workshopStore().url, {
      preserveScroll: true,
      onSuccess: () => {
        form.reset();
        setAsked(null);
        setNote(copy.sent(nameOf(project)));
      },
      onNetworkError: () => fail('unreachable'),
      onHttpException: () => fail('unexpected'),
      onError: () => {
        setRefusals((count) => count + 1);
        requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());
      },
    });
  };

  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn(
        cell,
        'relative isolate flex flex-col overflow-hidden bg-neutral-950 text-white dark:bg-neutral-900',
        wide && 'lg:grid lg:grid-cols-2 lg:gap-12',
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 -z-10 size-72 rounded-full bg-violet-500 opacity-40 blur-3xl"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 -z-10 size-72 rounded-full bg-sky-500 opacity-25 blur-3xl"
      />

      <div>
        <h2 id={`${id}-title`} className="text-2xl/8 font-medium tracking-[-0.03em]">
          {copy.title}
        </h2>
        <p className="mt-3 text-sm/6 text-pretty text-white/70">{copy.text}</p>
      </div>

      <form
        ref={root}
        onSubmit={submit}
        method="post"
        action={routes.workshopStore().url}
        noValidate={early.hydrated}
        className={cn('mt-6 flex flex-1 flex-col gap-6', wide && 'lg:mt-0')}
      >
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

        {/* Native radios, so the arrow keys move between them as usual. */}
        <fieldset>
          <legend className="sr-only">{copy.project}</legend>
          <div className="flex flex-wrap gap-2">
            {projects.map(({ key, name, icon }) => (
              <label key={key} className="cursor-pointer">
                <input
                  type="radio"
                  name="project"
                  value={key}
                  checked={project === key}
                  onChange={() => {
                    onProject(key);
                    setNote(null);
                    setAsked(null);
                    form.clearErrors();
                  }}
                  className="peer sr-only"
                />
                <span className="flex h-12 items-center gap-2 rounded-full border border-white/20 pr-4 pl-2 text-sm font-medium transition-colors peer-checked:border-white peer-checked:bg-white peer-checked:text-neutral-950 peer-focus-visible:ring-2 peer-focus-visible:ring-white peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-black hover:border-white/50">
                  {icon && <img src={icon} alt="" className="size-8" />}
                  {name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-auto flex flex-col gap-4">
          <div aria-live="polite">
            {note && (
              <p ref={thanks} tabIndex={-1} className="text-lg font-medium tracking-[-0.02em] text-pretty outline-none">
                {note}
              </p>
            )}
            {asked && (
              <button
                type="button"
                onClick={() => confirm(asked.url)}
                aria-disabled={confirming}
                className={cn('mt-4', button)}
              >
                {confirming ? copy.sending : copy.confirmButton}
              </button>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor={`${id}-email`} className="sr-only">
              {copy.email}
            </label>
            <input
              ref={field}
              id={`${id}-email`}
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={255}
              placeholder={copy.email}
              value={form.data.email}
              onChange={(event) => {
                form.setData('email', event.target.value);
                form.clearErrors();
                setTrouble(null);
                setNote(null);
                setAsked(null);
              }}
              aria-invalid={refused.email ? true : undefined}
              aria-describedby={error ? `${id}-error` : `${id}-notice`}
              className={cn(
                'field-text h-12 min-w-0 shrink-0 scroll-mt-28 rounded-full border border-white/20 bg-white/10 px-6 text-white placeholder:text-white/60 aria-invalid:border-rose-300 sm:flex-1 sm:shrink',
                ring,
              )}
            />
            <button
              type="submit"
              // Not disabled, which would drop the keyboard focus; submit() ignores a second press.
              aria-disabled={form.processing}
              className={button}
            >
              {form.processing ? copy.sending : copy.submit}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>

          {error && (
            <p
              key={refusals}
              id={`${id}-error`}
              role="alert"
              className="flex gap-1.5 text-xs leading-5 font-medium text-rose-300"
            >
              <CircleAlert className="mt-1 size-3 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}
          <p id={`${id}-notice`} className="text-xs leading-5 text-pretty text-white/70">
            <Notice text={copy.notice} />
          </p>
        </div>
      </form>
    </section>
  );
}
