import { useOwnerTime } from '@/hooks/use-owner-time';
import { useMessages } from '@/i18n';
import { launchConfetti } from '@/lib/confetti';
import { playSound } from '@/lib/sounds';
import { Cake } from 'lucide-react';
import { useEffect } from 'react';

/** Shows the celebration on any day: tedem.dev/#birthday. */
const PREVIEW_HASH = '#birthday';

/** Whether to celebrate: the owner's birthday, or the preview. False until mounted. */
export function useCelebration() {
  const { now, isBirthday } = useOwnerTime();

  return isBirthday || (now !== null && window.location.hash === PREVIEW_HASH);
}

/** Confetti comes by itself once per visit, not each time one returns to the home page. */
let greeted = false;

/**
 * Takes the place of the status line above the title on the owner's birthday, with
 * confetti as the page opens and a button for more.
 */
export function Birthday() {
  const t = useMessages();

  useEffect(() => {
    if (greeted) return;
    let stop = () => {};
    const timer = window.setTimeout(() => {
      greeted = true;
      stop = launchConfetti();
    }, 600);

    return () => {
      window.clearTimeout(timer);
      stop();
    };
  }, []);

  const celebrate = () => {
    launchConfetti();
    playSound('pop');
  };

  return (
    <p className="motion-safe:animate-in motion-safe:fade-in-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium">
      <span className="flex items-center gap-1.5">
        <Cake className="size-3" aria-hidden="true" />
        {t.hero.birthday}
      </span>
      <button
        type="button"
        onClick={celebrate}
        className="text-muted-foreground hover:text-foreground active:text-foreground focus-visible:ring-ring focus-visible:ring-offset-background cursor-pointer underline underline-offset-4 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2 motion-reduce:hidden"
      >
        {t.hero.celebrate}
      </button>
    </p>
  );
}
