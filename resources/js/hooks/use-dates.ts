import { usePage } from '@inertiajs/react';

/**
 * Writes the admin's dates in the owner's time zone. The server draws the pages first and runs on
 * UTC, so without naming one, it and the browser would write two different times.
 */
export function useDates() {
  const { timezone: timeZone } = usePage().props.time;
  const day = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone });
  const moment = new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  });

  return {
    /** "December 27, 2026" */
    formatDay: (iso: string) => day.format(new Date(iso)),
    /** "December 27, 2026 at 3:30 PM" */
    formatMoment: (iso: string) => moment.format(new Date(iso)),
  };
}
