import { usePage } from '@inertiajs/react';
import { useEffect, useState, useSyncExternalStore } from 'react';

/** The public forms, as their controllers name them (App\Concerns\ThanksSenders). */
type FormName = 'comment' | 'contact' | 'question' | 'release';

type Values = Record<string, string>;

const never = () => () => {};

/** False on the server and while the page the server drew is being taken over; true from then on. */
export function useHydrated() {
  return useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
}

const formOf = (action: string) => Array.from(document.forms).find((form) => form.getAttribute('action') === action);

/** What has been typed or picked in the form that posts to `action`, or null when nothing was. */
function readForm(action: string): Values | null {
  const changed = Array.from(formOf(action)?.elements ?? []).filter(
    (field): field is HTMLInputElement | HTMLTextAreaElement =>
      field instanceof HTMLTextAreaElement
        ? field.value !== field.defaultValue
        : field instanceof HTMLInputElement &&
          (field.type === 'radio'
            ? field.checked && !field.defaultChecked
            : field.type !== 'hidden' && field.value !== field.defaultValue),
  );

  return changed.length > 0 ? Object.fromEntries(changed.map(({ name, value }) => [name, value])) : null;
}

/**
 * A form is on the page before its script is, and people don't wait for that. Two things can
 * happen in that moment:
 *
 * - They type. React would empty the fields as it takes them over, so `onTyped` gets the text.
 * - They send it. The browser posts the form itself and the page opens anew: `sent` then has
 *   what the thanks mention, or `onTyped` gets the text back along with the server's errors.
 *
 * Until `hydrated`, the browser checks the fields (leave out `noValidate`), as nothing else does.
 */
export function useEarlyForm(name: FormName, action: string, onTyped: (typed: Values, errors: Values) => void) {
  const hydrated = useHydrated();
  const { props, flash } = usePage();
  // Only the page the server drew can have this, not one that a link led to.
  const [early] = useState(!hydrated);
  // Read during the first render, the last moment the fields hold it.
  const [typed] = useState(() => (early && typeof document !== 'undefined' ? readForm(action) : null));
  const result = flash.sent as Values | undefined;

  useEffect(() => {
    if (!early || !(typed || props.typed)) return;

    onTyped({ ...props.typed, ...typed }, props.typed ? (props.errors as Values) : {});

    if (props.typed) {
      // The page opened at its top. Once the errors are on it: the first field that needs another
      // look, or the button when it wasn't for a field.
      requestAnimationFrame(() =>
        formOf(action)?.querySelector<HTMLElement>('[aria-invalid=true], [type=submit]')?.focus(),
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, for the page as it opened
  }, []);

  return { hydrated, sent: early && result?.form === name ? result : null };
}
