import type { NoteColor } from '@/types';
import { cn } from '@/lib/utils';
import type { CSSProperties } from 'react';

/*
 * The question jar on /ask: folded notes behind glass. Colored ones are questions, white ones
 * are ideas for those who don't know what to ask. A note that is sent falls in through the
 * neck, and one that is pulled leaves the same way, while the lid steps aside. The motion is in
 * app.css under "The question jar", and all of it is left out for those who prefer less.
 */

export type JarNote = NoteColor | 'idea';

/** Each color of paper: one to shine, one deep enough to carry white text. None is red, which is for errors. */
export const NOTE_LOOKS: Record<NoteColor, { tint: string; deep: string }> = {
  yellow: { tint: '#f59e0b', deep: '#b45309' },
  pink: { tint: '#ec4899', deep: '#be185d' },
  violet: { tint: '#8b5cf6', deep: '#6d28d9' },
  blue: { tint: '#0ea5e9', deep: '#0369a1' },
  green: { tint: '#10b981', deep: '#047857' },
};

/** Keep in step with App\Models\Question::COLORS. */
export const NOTE_COLORS = Object.keys(NOTE_LOOKS) as NoteColor[];

/** A color of paper as the variables that the letter's parts (contact-letter.tsx) are drawn with. */
export function noteColors(color: NoteColor): CSSProperties {
  const { tint, deep } = NOTE_LOOKS[color];

  return { '--tint': tint, '--tint-deep': deep } as CSSProperties;
}

/** A note folded to a square, drawn around its own center, 52 units wide. */
function Folded({ note }: { note: JarNote }) {
  const { tint, deep } = note === 'idea' ? { tint: '#f8fafc', deep: '#475569' } : NOTE_LOOKS[note];

  return (
    <g>
      <rect x="-26" y="-26" width="52" height="52" rx="7" fill={tint} stroke={deep} strokeOpacity="0.45" />
      {/* The folds: One corner lies over the others and catches the light. */}
      <path d="M-26 -19Q-26 -26 -19 -26H19Q26 -26 26 -19L0 4Z" fill="#fff" fillOpacity="0.28" />
      <path d="M-26 19V-19L0 4L26 -19V19Q26 26 19 26H-19Q-26 26 -26 19Z" fill={deep} fillOpacity="0.14" />
      {note === 'idea' ? (
        <path d="M0 -10L3 -3L10 0L3 3L0 10L-3 3L-10 0L-3 -3Z" fill={deep} />
      ) : (
        <path
          d="M-6 -6Q-6 -12 0 -12T6 -6Q6 -2 0 1V5M0 11V11.5"
          fill="none"
          stroke="#fff"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

/** How many notes the jar has room for; the rest are in the list under it. */
export const JAR_ROOM = 21;

/** Where a note lies in the pile: rows of four and three, each a little off, always the same way. */
function place(index: number) {
  const pair = Math.floor(index / 7);
  const inPair = index % 7;
  const short = inPair > 3;
  const column = short ? inPair - 4 : inPair;

  return {
    x: (short ? 100 : 70) + column * 60 + (((index * 37) % 13) - 6),
    y: 354 - (pair * 2 + (short ? 1 : 0)) * 41 + (((index * 23) % 9) - 4),
    turn: ((index * 47) % 50) - 25,
  };
}

/** `falling`: the last note has just been sent. `lifted`: the note on its way out, by position. */
export function Jar({
  notes,
  falling,
  lifted,
  className,
}: {
  notes: readonly JarNote[];
  falling: boolean;
  lifted: number | null;
  className?: string;
}) {
  const pile = notes.slice(-JAR_ROOM);
  const moving = falling || lifted !== null;

  return (
    <svg viewBox="0 -40 320 440" fill="none" className={cn('overflow-visible', className)} aria-hidden="true">
      <ellipse cx="160" cy="392" rx="122" ry="9" className="fill-foreground/15 blur-[6px]" />

      {/* The back of the glass, and what is seen through it. */}
      <path d={GLASS} className="fill-foreground/[0.04]" />
      {pile.map((note, index) => {
        const { x, y, turn } = place(index);
        const last = index === pile.length - 1;

        return (
          <g key={notes.length - pile.length + index} transform={`translate(${x} ${y})`}>
            <g
              style={{ '--neck': `${160 - x}px`, '--mouth': `${70 - y}px` } as CSSProperties}
              className={cn(
                falling && last && 'motion-safe:animate-[jar-drop_1.3s_both]',
                lifted === index && 'motion-safe:animate-[jar-lift_750ms_ease-in_both]',
              )}
            >
              <g transform={`rotate(${turn})`}>
                <Folded note={note} />
              </g>
            </g>
          </g>
        );
      })}

      {/* The front: a tint, the edge, and the light on it. */}
      <path d={GLASS} className="stroke-foreground/25 fill-white/10 dark:fill-white/[0.04]" strokeWidth="2.5" />
      <path d="M44 150V342" className="stroke-white/70 dark:stroke-white/35" strokeWidth="7" strokeLinecap="round" />
      <path d="M58 138V170" className="stroke-white/70 dark:stroke-white/35" strokeWidth="5" strokeLinecap="round" />
      <path d="M278 250V346" className="stroke-white/50 dark:stroke-white/20" strokeWidth="4" strokeLinecap="round" />
      <rect
        x="66"
        y="58"
        width="188"
        height="16"
        rx="8"
        className="fill-background stroke-foreground/25"
        strokeWidth="2.5"
      />

      {/* The lid wears the color of the paper that is being written on. */}
      <g
        className={cn(
          'origin-bottom-right [transform-box:fill-box]',
          moving && 'motion-safe:animate-[jar-lid_1.3s_ease-in-out]',
        )}
      >
        <rect x="60" y="16" width="200" height="42" rx="14" className="fill-(--tint)" />
        <rect x="60" y="16" width="200" height="15" rx="7.5" fill="#fff" fillOpacity="0.22" />
        <path
          d="M84 36V50M108 36V50M132 36V50M156 36V50M180 36V50M204 36V50M228 36V50"
          stroke="#fff"
          strokeOpacity="0.28"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

const GLASS = 'M76 74V88C76 106 26 104 26 148V346Q26 390 70 390H250Q294 390 294 346V148C294 104 244 106 244 88V74Z';

/** A few folded notes on their own, for the cards that lead to /ask. */
export function LooseNotes({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 176 96" fill="none" className={className} aria-hidden="true">
      <g transform="translate(40 56) rotate(-14)">
        <Folded note="violet" />
      </g>
      <g transform="translate(136 54) rotate(16)">
        <Folded note="blue" />
      </g>
      <g transform="translate(88 42) rotate(4) scale(1.15)">
        <Folded note="yellow" />
      </g>
    </svg>
  );
}

/** One folded note, beside a question. */
export function NoteMark({ color, className }: { color: NoteColor; className?: string }) {
  return (
    <svg viewBox="-34 -34 68 68" fill="none" className={className} aria-hidden="true">
      <g transform="rotate(-8)">
        <Folded note={color} />
      </g>
    </svg>
  );
}
