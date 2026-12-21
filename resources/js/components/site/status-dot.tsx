import type { OwnerPhase } from '@/content/profile';
import { cn } from '@/lib/utils';

const TONES: Record<OwnerPhase, string> = {
  atDesk: 'bg-emerald-500',
  asleep: 'bg-sky-500',
  weekend: 'bg-violet-500',
  away: 'bg-amber-500',
};

/**
 * The small round dot that marks a live state, the same everywhere on the site: green when
 * the owner is available or at the desk, blue while asleep, violet at the weekend, amber
 * when away. `status-pill` in app.css uses the same colors. Decorative: the text next to it says the same thing.
 */
export function StatusDot({ phase = 'atDesk', className }: { phase?: OwnerPhase; className?: string }) {
  return (
    <span aria-hidden="true" className={cn('inline-flex size-1.5 shrink-0 rounded-full', TONES[phase], className)} />
  );
}
