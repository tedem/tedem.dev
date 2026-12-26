import { usePage } from '@inertiajs/react';
import { Button } from '@/ui/button';
import { toast } from '@/ui/toast';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
import { acceptAll, useCookieConsent } from '@/lib/cookie-consent';

/** Under the themes, when the chosen one would be gone after a reload: why, and what keeps it. */
export default function ThemeMemory({ onAllowed }: { onAllowed: () => void }) {
  const { appearance } = useAppearance();
  const { choices } = useCookieConsent(usePage().props.cookieConsent);

  // "System" needs no memory: It's what a reload brings back.
  const forgotten = !choices?.preferences && appearance !== 'system';

  return (
    <>
      {/* There while empty too: A screen reader reads only what changes in it. */}
      <p role="status" className={cn('text-muted-foreground text-sm/6 text-pretty', !forgotten && 'sr-only')}>
        {forgotten &&
          `This theme is gone when you reload the page: A preference cookie keeps it, and you haven't allowed those in this browser. If you allow them, you can change your mind at any time, under "Cookie settings" at the bottom of the site.`}
      </p>
      {forgotten && (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() => {
            acceptAll();
            toast.success('Preference cookies allowed. This browser keeps your theme.');
            onAllowed();
          }}
        >
          Allow preference cookies
        </Button>
      )}
    </>
  );
}
