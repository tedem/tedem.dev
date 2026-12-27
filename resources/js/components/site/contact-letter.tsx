import { useOnScreen } from '@/hooks/use-on-screen';
import { cn } from '@/lib/utils';
import {
  AppWindow,
  Check,
  DraftingCompass,
  Gamepad2,
  Globe,
  type LucideIcon,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { type ComponentProps, type CSSProperties, type ReactNode, type Ref, useRef } from 'react';

/*
 * What makes the contact form (contact-form.tsx) a letter: the light behind it and on its
 * edge, in the color of the topic and brighter with every part filled in; the stamp that the
 * topic puts on it; its fields; and the paper plane it leaves as. The motion is in app.css
 * under "The contact form", and all of it is left out for those who prefer less.
 */

export type Topic = 'web' | 'mobile' | 'game' | 'desktop' | 'cad' | 'other';

/** Each topic's icon and colors: one to shine, one deep enough to carry white text. None is red, which is for errors. */
export const TOPIC_LOOKS: Record<Topic, { icon: LucideIcon; tint: string; deep: string }> = {
  web: { icon: Globe, tint: '#0ea5e9', deep: '#0369a1' },
  mobile: { icon: Smartphone, tint: '#8b5cf6', deep: '#6d28d9' },
  game: { icon: Gamepad2, tint: '#ec4899', deep: '#be185d' },
  desktop: { icon: AppWindow, tint: '#f59e0b', deep: '#a84b08' },
  cad: { icon: DraftingCompass, tint: '#84cc16', deep: '#47730e' },
  other: { icon: Sparkles, tint: '#10b981', deep: '#047857' },
};

/** The letter's colors as variables; the topic-less letter wears the last one's green. */
export function letterColors(topic: Topic | ''): CSSProperties {
  const { tint, deep } = TOPIC_LOOKS[topic || 'other'];

  return { '--tint': tint, '--tint-deep': deep } as CSSProperties;
}

/**
 * The light: two slow clouds, one under the pointer (`--x`, `--y`), and a line of light that
 * runs around the edge. Fills the card, which must be positioned, isolated, and clip; its
 * corners are the card's (app.css) less the border it lies within. It moves only while on screen.
 */
export function LetterLight({ progress, ref }: { progress: number; ref?: Ref<HTMLDivElement> }) {
  const edge = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(edge);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 rounded-[calc(1.75rem-1px)]"
      style={{ '--lit': progress, '--play': onScreen ? 'running' : 'paused' } as CSSProperties}
    >
      <div className="letter-cloud absolute -top-40 -right-24 size-120 rounded-full" />
      <div className="letter-cloud absolute -bottom-52 -left-32 size-120 rounded-full [animation-delay:-9s]" />
      <div className="letter-pointer absolute inset-0" />
      <div ref={edge} className="letter-rim absolute inset-0 rounded-[inherit]" />
    </div>
  );
}

/** The stamp: a place kept for it, then the topic's own, and a postmark once all is filled in. */
export function Stamp({ topic, ready }: { topic: Topic | ''; ready: boolean }) {
  const Icon = topic ? TOPIC_LOOKS[topic].icon : null;

  return (
    <div
      aria-hidden="true"
      className="relative h-24 w-20 shrink-0 origin-top-right select-none max-sm:-ml-4 max-sm:scale-80"
    >
      <span className="border-field absolute inset-1 rounded-lg border border-dashed opacity-60" />
      {Icon && (
        <span
          key={topic}
          className="absolute inset-0 rotate-4 drop-shadow-[0_6px_10px_rgb(0_0_0/0.3)] motion-safe:animate-[stamp-stick_520ms_cubic-bezier(0.2,1.4,0.4,1)_both]"
        >
          <span className="letter-stamp absolute inset-0 bg-white p-1.5">
            <span className="flex size-full flex-col items-center justify-between rounded-[3px] bg-linear-to-br from-(--tint) to-(--tint-deep) py-2 text-white">
              <Icon className="mt-1.5 size-8" strokeWidth={1.5} />
              <span className="text-[0.625rem] leading-none font-semibold">tedem.dev</span>
            </span>
          </span>
        </span>
      )}
      {ready && (
        <svg
          viewBox="0 0 120 60"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="text-foreground/75 absolute -bottom-2 -left-14 w-28 -rotate-12 motion-safe:animate-[stamp-mark_380ms_cubic-bezier(0.2,1.2,0.4,1)_both] max-sm:-bottom-7 max-sm:-left-3 max-sm:w-22"
        >
          <circle cx="30" cy="30" r="26" />
          <circle cx="30" cy="30" r="18" />
          <path d="M22 30l6 6 11-12" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M60 16q7-6 14 0t14 0 14 0 14 0M60 28q7-6 14 0t14 0 14 0 14 0M60 40q7-6 14 0t14 0 14 0 14 0" />
        </svg>
      )}
    </div>
  );
}

/** What stands around every field: its edge, which takes the letter's color while in use, or the error's. */
export const fieldBox =
  'relative rounded-lg border border-field bg-background/50 transition-[border-color,box-shadow] duration-300 focus-within:border-(--tint) focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--tint)_22%,transparent),0_12px_36px_-12px_color-mix(in_oklab,var(--tint)_60%,transparent)] has-aria-invalid:border-destructive has-aria-invalid:focus-within:border-destructive has-aria-invalid:focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--destructive)_20%,transparent)]';

/** A check mark that is drawn once what it stands by is right. */
export function CheckMark({ shown }: { shown: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-5 shrink-0 items-center justify-center rounded-full bg-(--tint-deep) text-white transition-[scale,opacity] duration-400 ease-[cubic-bezier(0.2,1.6,0.4,1)] motion-reduce:transition-none',
        shown ? 'scale-100 opacity-100' : 'scale-0 opacity-0',
      )}
    >
      <Check className="size-3" strokeWidth={3} />
    </span>
  );
}

/** A one-line field whose label sits in it, and steps up when there is something to read. */
export function LetterField({
  label,
  icon: Icon,
  valid,
  id,
  ...props
}: ComponentProps<'input'> & { label: string; icon: LucideIcon; valid: boolean; id: string }) {
  return (
    <div className={cn(fieldBox, 'group/field flex h-15 items-center gap-3 px-4')}>
      <Icon
        aria-hidden="true"
        className="text-muted-foreground group-focus-within/field:text-foreground size-5 shrink-0 transition-colors"
      />
      <span className="relative h-full min-w-0 flex-1">
        <input
          id={id}
          placeholder=" "
          className="peer field-text size-full bg-transparent pt-5 outline-none autofill:shadow-[inset_0_0_0_100px_var(--card)] autofill:[-webkit-text-fill-color:var(--foreground)]"
          {...props}
        />
        <label
          htmlFor={id}
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-0 origin-left -translate-y-1/2 text-base transition-[top,scale] duration-200 ease-out peer-not-placeholder-shown:top-4.5 peer-not-placeholder-shown:scale-75 peer-autofill:top-4.5 peer-autofill:scale-75 peer-focus:top-4.5 peer-focus:scale-75 motion-reduce:transition-none"
        >
          {label}
        </label>
      </span>
      <CheckMark shown={valid} />
    </div>
  );
}

/** How much of the message's room is used, as a ring; the number is said beside it. */
export function RoomRing({ used }: { used: number }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" strokeWidth="2.5" className="size-3 -rotate-90" aria-hidden="true">
      <circle cx="10" cy="10" r="8" className="stroke-foreground/15" />
      <circle
        cx="10"
        cy="10"
        r="8"
        pathLength="100"
        strokeDasharray="100"
        strokeDashoffset={100 - Math.min(1, used) * 100}
        className={cn(
          'transition-[stroke-dashoffset] duration-300',
          used > 1 ? 'stroke-destructive' : 'stroke-(--tint)',
        )}
      />
    </svg>
  );
}

/** One bar per part of the letter, lit as each is done. */
export function Progress({ done, text }: { done: readonly boolean[]; text: string }) {
  return (
    <div className="flex items-center gap-4">
      <span className="flex flex-1 gap-1.5" aria-hidden="true">
        {done.map((lit, index) => (
          <span key={index} className="bg-foreground/10 h-1.5 flex-1 overflow-hidden rounded-full">
            <span
              className={cn(
                'block size-full origin-left rounded-full bg-(--tint) shadow-[0_0_12px_var(--tint)] transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
                !lit && 'scale-x-0',
              )}
            />
          </span>
        ))}
      </span>
      <span className="text-muted-foreground text-xs font-medium tabular-nums">{text}</span>
    </div>
  );
}

/** The way the plane takes: in from the left, once around, and out at the top right. */
const FLIGHT = 'M-40 250C90 262 190 236 268 172C330 120 330 48 274 46C216 44 214 126 288 146C390 174 500 96 660 -40';

/** The sky a sent letter crosses, its trail behind it; `children` stand under it. */
export function Flight({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <svg viewBox="0 0 600 280" fill="none" className="-mt-6 w-full max-w-xl overflow-visible" aria-hidden="true">
        <defs>
          <mask id="flight-trail" maskUnits="userSpaceOnUse" x="-60" y="-60" width="760" height="380">
            <path
              d={FLIGHT}
              pathLength="1"
              stroke="#fff"
              strokeWidth="8"
              strokeDasharray="1"
              className="motion-safe:animate-[flight-trail_2.6s_cubic-bezier(0.45,0.05,0.35,1)_both]"
            />
          </mask>
        </defs>
        <path
          d={FLIGHT}
          mask="url(#flight-trail)"
          stroke="var(--tint)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="1 9"
        />
        <g
          style={{ offsetPath: `path("${FLIGHT}")` }}
          className="[offset-distance:62%] motion-safe:animate-[flight-plane_2.6s_cubic-bezier(0.45,0.05,0.35,1)_both]"
        >
          {/* A folded sheet seen from the side: far wing, keel, near wing. */}
          <g className="drop-shadow-[0_8px_10px_rgb(0_0_0/0.35)]">
            <path d="M34 0L-26 -24L-14 -3Z" fill="#fff" />
            <path d="M34 0L-14 -3L-12 14Z" fill="var(--tint-deep)" />
            <path d="M34 0L-12 14L-3 4Z" fill="var(--tint)" />
            <path d="M34 0L-14 -3L-30 12L-3 4Z" fill="#e8eef5" />
          </g>
        </g>
      </svg>
      {children}
    </div>
  );
}
