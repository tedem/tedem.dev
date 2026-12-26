import { StatusDot } from '@/components/site/status-dot';
import { Button } from '@/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/ui/dialog';
import { Switch } from '@/ui/switch';
import { useMessages, useRoutes } from '@/i18n';
import {
  acceptAll,
  type ConsentCategory,
  type ConsentChoices,
  OPTIONAL_CATEGORIES,
  rejectAll,
  saveConsent,
  setCookieSettingsOpen,
  useCookieConsent,
} from '@/lib/cookie-consent';
import { focusPage } from '@/lib/focus-page';
import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { type Ref, useId, useRef, useState } from 'react';

/* -------------------------------------------------------------------------- */
/* Content                                                                    */
/* -------------------------------------------------------------------------- */

type Category = ConsentCategory | 'necessary';

/** The cookies behind each category, shown so the visitor can check them in the browser. */
const COOKIES: Record<Category, readonly string[]> = {
  necessary: ['tedem-session', 'XSRF-TOKEN', 'cookie_consent'],
  // Keep in step with lib/preference-storage.ts and the privacy policy.
  preferences: ['appearance', 'sounds', 'terminal-theme', 'seen-statuses'],
};

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

/** The small label that opens the banner and the dialog, like the cell labels on the home page. */
function Eyebrow({ className }: { className?: string }) {
  const t = useMessages();

  return <p className={cn('text-muted-foreground text-xs font-medium', className)}>{t.cookies.region}</p>;
}

/** "No tracking" note: a static dot and a line of subtle text. */
function TrackingStatus() {
  const t = useMessages();

  return (
    <p className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
      <StatusDot />
      {t.cookies.noTracking}
    </p>
  );
}

function CategoryRow({
  category,
  checked,
  onCheckedChange,
}: {
  category: Category;
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
}) {
  const t = useMessages();
  const id = useId();
  const locked = category === 'necessary';
  const copy = t.cookies.categories[category];

  return (
    <li className="px-gutter flex flex-wrap gap-4 py-6 sm:gap-6">
      {/* The switch goes under the text only where enlarged text needs the whole width. */}
      <div className="min-w-0 flex-[1_1_9rem]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 id={`${id}-title`} className="text-sm font-medium">
            {copy.title}
          </h3>
          {locked && <span className="text-muted-foreground text-xs font-medium">{t.cookies.alwaysOn}</span>}
        </div>

        <p id={`${id}-text`} className="text-muted-foreground mt-2 text-sm/6 text-pretty">
          {copy.text}
        </p>

        <ul role="list" className="mt-6 flex flex-wrap gap-2">
          {COOKIES[category].map((name) => (
            <li key={name} className="chip border-border border">
              {name}
            </li>
          ))}
        </ul>
      </div>

      <div className="ml-auto flex flex-col items-end gap-2 pt-0.5">
        <Switch
          checked={locked || checked}
          disabled={locked}
          onCheckedChange={onCheckedChange}
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-text`}
        />
        <span className="text-muted-foreground text-xs font-medium" aria-hidden="true">
          {locked || checked ? t.cookies.on : t.cookies.off}
        </span>
      </div>
    </li>
  );
}

/**
 * Settings dialog. Its draft starts from the saved choice each time it opens
 * (the parent remounts it with a new key), and nothing is stored until a button is pressed.
 */
function SettingsDialog({
  open,
  saved,
  onClosed,
}: {
  open: boolean;
  saved: ConsentChoices | null;
  /** Says where the focus goes; `followed` is true when the link to the policy closed this. */
  onClosed: (event: Event, followed: boolean) => void;
}) {
  const t = useMessages();
  const routes = useRoutes();
  const followed = useRef(false);
  const [draft, setDraft] = useState<ConsentChoices>(
    () => saved ?? (Object.fromEntries(OPTIONAL_CATEGORIES.map((category) => [category, false])) as ConsentChoices),
  );

  return (
    <Dialog backCloses open={open} onOpenChange={setCookieSettingsOpen}>
      <DialogContent
        closeLabel={t.common.close}
        onCloseAutoFocus={(event) => onClosed(event, followed.current)}
        // Outside .site-root, so the capsule and glass buttons and the cards' corners are set here.
        className="[&_[data-slot=button][data-variant=outline]]:glass max-h-[calc(100dvh-2rem)] grid-cols-[minmax(0,1fr)] gap-0 overflow-y-auto rounded-2xl p-0 break-words sm:max-w-lg [&_[data-slot=button]]:rounded-full"
      >
        <div className="border-border p-gutter border-b">
          <Eyebrow />
          <DialogTitle className="mt-4 text-lg/[1.3] font-medium tracking-[-0.02em]">
            {t.cookies.settingsTitle}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground mt-2 text-sm/6 text-pretty">
            {t.cookies.settingsText}
          </DialogDescription>
          <Link
            href={`${routes.privacy().url}#cookies`}
            onClick={(event) => {
              // With one of these keys the policy opens elsewhere, and this page stays.
              followed.current = !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
              setCookieSettingsOpen(false);
            }}
            className={cn(
              'group text-foreground mt-6 inline-flex items-center gap-2 text-sm font-medium transition-colors',
              focusRing,
            )}
          >
            <span className="link-slide">{t.cookies.policyLink}</span>
            <ArrowRight
              className="size-4 transition-transform motion-safe:group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <ul role="list" className="divide-border divide-y">
          <CategoryRow category="necessary" checked />
          {OPTIONAL_CATEGORIES.map((category) => (
            <CategoryRow
              key={category}
              category={category}
              checked={draft[category]}
              onCheckedChange={(checked) => setDraft((current) => ({ ...current, [category]: checked }))}
            />
          ))}
        </ul>

        <div className="border-border p-gutter flex flex-col-reverse gap-3 border-t sm:flex-row sm:items-center sm:gap-2 max-sm:[&>button]:h-auto max-sm:[&>button]:min-h-11 max-sm:[&>button]:py-1.5 max-sm:[&>button]:whitespace-normal">
          <Button type="button" variant="outline" className="sm:mr-auto" onClick={rejectAll}>
            {t.cookies.rejectAll}
          </Button>
          <Button type="button" variant="outline" onClick={() => saveConsent(draft)}>
            {t.cookies.save}
          </Button>
          <Button type="button" onClick={acceptAll}>
            {t.cookies.acceptAll}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * First-visit banner. Not modal: The page stays usable behind it, and it's a
 * labeled region so screen reader users can find it. Accept and reject sit side by side
 * at the same size; neither choice is hidden behind another step. On a phone it's tighter
 * (no label row, smaller padding) so it leaves most of the first screen to the page; held
 * sideways, it's a low, wide bar with the text beside the answers, clear of the notch.
 */
function Banner({ customize, onCustomize }: { customize: Ref<HTMLButtonElement>; onCustomize: () => void }) {
  const t = useMessages();
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        // Without scripts no answer could be given, and nothing optional is stored.
        'fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom))] z-40 sm:inset-x-auto sm:left-6 sm:w-[25rem] md:bottom-6 print:hidden noscript:hidden',
        // Never over the header: On a short screen or with large text the text scrolls, and the answers stay.
        'glass glass-thick flex max-h-[calc(100dvh-84px-4.75rem)] flex-col overflow-hidden rounded-2xl max-sm:overflow-y-auto md:max-h-[calc(100dvh-6.5rem)]',
        'sideways:left-[max(0.75rem,env(safe-area-inset-left))] sideways:right-[max(0.75rem,env(safe-area-inset-right))] sideways:mx-auto sideways:w-auto sideways:max-w-4xl sideways:flex-row sideways:md:bottom-[max(0.75rem,env(safe-area-inset-bottom))]',
        'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300',
      )}
    >
      <div className="sideways:flex sideways:flex-1 sideways:flex-col sideways:[justify-content:safe_center] sideways:py-3 sideways:pr-2 sideways:pl-6 min-h-0 overflow-y-auto p-4 sm:p-6">
        <div className="sideways:hidden mb-4 flex items-center justify-between gap-4 max-sm:hidden">
          <Eyebrow />
          <TrackingStatus />
        </div>

        <h2 id={titleId} className="text-base/[1.3] font-medium tracking-[-0.02em] text-balance sm:text-lg/[1.3]">
          {t.cookies.title}
        </h2>
        <p className="text-muted-foreground sideways:mt-1 sideways:text-sm/5 mt-2 text-sm/5 text-pretty sm:text-sm/6">
          {t.cookies.text}
        </p>
      </div>

      {/* Accept and reject at the same size: Neither answer is nudged. */}
      <div className="border-border sideways:w-[min(50%,19rem)] sideways:justify-center sideways:gap-1 sideways:border-t-0 sideways:px-4 sideways:py-1 flex shrink-0 flex-col gap-3 border-t p-4 sm:p-6">
        <div className="sideways:gap-y-1 grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.75rem),1fr))] gap-2">
          <Button
            type="button"
            variant="outline"
            className="sideways:h-[min(2.25rem,38px)] sideways:px-2 sideways:leading-none max-sm:px-2"
            onClick={rejectAll}
          >
            {t.cookies.rejectAll}
          </Button>
          <Button
            type="button"
            className="sideways:h-[min(2.25rem,38px)] sideways:px-2 sideways:leading-none max-sm:px-2"
            onClick={acceptAll}
          >
            {t.cookies.acceptAll}
          </Button>
        </div>
        <Button
          ref={customize}
          type="button"
          variant="ghost"
          className="text-muted-foreground sideways:h-[min(2rem,38px)] sideways:leading-none w-full"
          onClick={onCustomize}
        >
          {t.cookies.customize}
        </Button>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Cookie consent                                                             */
/* -------------------------------------------------------------------------- */

export default function CookieConsent() {
  const { cookieConsent } = usePage().props;
  const { choices, decided, settingsOpen } = useCookieConsent(cookieConsent);
  // A new key each time the dialog opens resets its draft to the saved choice.
  const [openCount, setOpenCount] = useState(0);
  const [wasOpen, setWasOpen] = useState(settingsOpen);
  const customize = useRef<HTMLButtonElement>(null);
  const fromBanner = useRef(false);

  const onCustomize = () => {
    fromBanner.current = true;
    setCookieSettingsOpen(true);
  };

  const onClosed = (event: Event, followed: boolean) => {
    // The banner was away since it opened the settings, so its button is a new one.
    const button = fromBanner.current ? customize.current : null;
    fromBanner.current = false;
    if (followed) {
      // On to the policy, not back; on another page it's PageAnnouncer that moves the focus.
      event.preventDefault();
      focusPage();
    } else if (button) {
      event.preventDefault();
      button.focus({ preventScroll: true });
    }
  };

  if (settingsOpen !== wasOpen) {
    setWasOpen(settingsOpen);
    if (settingsOpen) setOpenCount((count) => count + 1);
  }

  return (
    <>
      {!decided && !settingsOpen && <Banner customize={customize} onCustomize={onCustomize} />}
      <SettingsDialog key={openCount} open={settingsOpen} saved={choices} onClosed={onClosed} />
    </>
  );
}
