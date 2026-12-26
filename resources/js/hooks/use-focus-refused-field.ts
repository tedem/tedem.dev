import { router } from '@inertiajs/react';
import { useEffect } from 'react';

type Sent = { form: HTMLFormElement; button: HTMLElement | null; visit: string | null };

/**
 * After a form is refused, takes the focus to its first refused field, where the reason is read, or
 * back to the button that sent it. Whoever has gone on writing meanwhile, or gone somewhere else on
 * the page, stays there.
 */
export function useFocusRefusedField(): void {
  useEffect(() => {
    let sent: Sent | null = null;

    const onSubmit = (event: SubmitEvent) => {
      sent =
        event.target instanceof HTMLFormElement ? { form: event.target, button: event.submitter, visit: null } : null;
    };
    const onMoveOn = () => (sent = null);

    document.addEventListener('submit', onSubmit, true);
    document.addEventListener('input', onMoveOn, true);
    document.addEventListener('focusin', onMoveOn, true);

    const removers = [
      // A page fetched ahead or a second press has visits of its own: Only the form's counts.
      router.on('start', ({ detail: { visit } }) => {
        if (sent?.visit === null && !visit.prefetch && !visit.async) sent.visit = visit.id;
      }),
      router.on('error', ({ detail: { visitId } }) => {
        if (!sent || sent.visit !== visitId) return;
        const refused = sent;

        // Once the errors are drawn.
        requestAnimationFrame(() =>
          setTimeout(() => {
            if (sent !== refused) return;
            const field = refused.form.querySelector<HTMLElement>(':is(input, select, textarea)[aria-invalid=true]');
            if (field) field.focus();
            else if (document.activeElement === document.body) refused.button?.focus();
          }),
        );
      }),
    ];

    return () => {
      document.removeEventListener('submit', onSubmit, true);
      document.removeEventListener('input', onMoveOn, true);
      document.removeEventListener('focusin', onMoveOn, true);
      removers.forEach((remove) => remove());
    };
  }, []);
}
