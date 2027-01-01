import { cell, CellLabel } from '@/components/site/cells';
import { useMessages } from '@/i18n';
import { useMotionStopped } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useRef, useState } from 'react';

/*
 * Quotes in a wide card of their own, a pause between how the owner works and the way to write
 * to them: a small label, where it was said across from it, the words at the foot. One at a
 * time (`hero.quotes` in i18n/messages). The bar of the line on show fills up, and the next one comes when it's
 * full; the bar is the clock, so it waits while the pointer or the keyboard focus is here, and
 * while the tab is in the background. Those who prefer less motion change the lines by hand.
 */

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

/** Pixels a finger has to travel sideways to turn to another line. */
const SWIPE = 40;

/** One word, which rises into place after the ones before it, and leaves with all the others. */
function Word({ text, index, shown }: { text: string; index: number; shown: boolean }) {
  return (
    <span
      className={cn(
        'inline-block max-w-full break-words transition-[opacity,translate,filter] ease-out motion-reduce:transition-none',
        shown ? 'duration-700' : '-translate-y-2 opacity-0 blur-[3px] duration-300',
      )}
      style={{ transitionDelay: shown ? `${250 + index * 90}ms` : '0ms' }}
    >
      {text}
    </span>
  );
}

type Line = { lead: string; mark: string; author: string; source: string };

function Slide({ line, shown }: { line: Line; shown: boolean }) {
  const lead = line.lead.split(' ');
  const mark = line.mark.split(' ');
  // The spaces stand between the words, not in them, so the line still breaks there.
  const words = (texts: string[], from: number) =>
    texts.flatMap((text, index) => [
      index > 0 && ' ',
      <Word key={text + index} text={text} index={from + index} shown={shown} />,
    ]);

  return (
    <figure
      aria-hidden={!shown}
      className={cn(
        'col-start-1 row-start-1 flex flex-col justify-between gap-8',
        // Hidden only once it has faded out.
        !shown && 'invisible transition-[visibility] delay-300 motion-reduce:delay-0',
      )}
    >
      <figcaption
        className={cn(
          'flex flex-wrap items-center justify-between gap-x-4 gap-y-1 transition-opacity',
          shown ? 'delay-300 duration-700' : 'opacity-0 duration-300',
        )}
      >
        <CellLabel>
          <cite className="not-italic">{line.author}</cite>
        </CellLabel>
        <span className="text-muted-foreground text-xs font-medium">{line.source}</span>
      </figcaption>
      {/* The heading's two tones: The last words are lit. Clear of the buttons from lg. */}
      <blockquote className="text-subtle max-w-3xl text-2xl/[1.2] font-medium tracking-[-0.035em] text-balance md:text-[2rem]/[1.15] lg:max-w-[min(48rem,100%-16rem)] lg:pointer-coarse:max-w-[min(48rem,100%-24rem)]">
        <p>
          {words([`"${lead[0]}`, ...lead.slice(1)], 0)}{' '}
          <span className="text-foreground">
            {words([...mark.slice(0, -1), `${mark[mark.length - 1]}"`], lead.length)}
          </span>
        </p>
      </blockquote>
    </figure>
  );
}

/** The bar of one line: a dot, or while the line is on show the clock that fills up. */
function Bar({ current, paused, onEnd }: { current: boolean; paused: boolean; onEnd: () => void }) {
  return (
    <span
      className={cn(
        'bg-foreground/15 block h-[6px] overflow-hidden rounded-full transition-[width] duration-500 motion-reduce:transition-none',
        current ? 'w-[36px]' : 'w-[6px]',
      )}
    >
      {current && (
        <span
          onAnimationEnd={onEnd}
          className={cn(
            'bg-foreground block size-full origin-left rounded-full motion-safe:animate-[story-progress_8s_linear_both]',
            // Important, as the `animation` shorthand above would set it running again.
            'group-hover/quotes:[animation-play-state:paused]! group-has-focus-visible/quotes:[animation-play-state:paused]!',
            paused && '[animation-play-state:paused]!',
          )}
        />
      )}
    </span>
  );
}

export function Quotes() {
  const { label, previous, next, pause, play, go, lines } = useMessages().hero.quotes;
  const [shown, setShown] = useState(0);
  // The footer's switch stops and starts them too; the button here still has the last word.
  const stopped = useMotionStopped();
  const [wasStopped, setWasStopped] = useState(stopped);
  const [paused, setPaused] = useState(stopped);
  if (stopped !== wasStopped) {
    setWasStopped(stopped);
    setPaused(stopped);
  }
  const start = useRef<number | null>(null);
  const turn = (by: number) => setShown((index) => (index + by + lines.length) % lines.length);
  const control = cn(
    'text-muted-foreground hover:text-foreground active:text-foreground hover:bg-foreground/[0.07] active:bg-foreground/[0.14] flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors pointer-coarse:size-[44px]',
    focusRing,
  );

  return (
    <section
      aria-label={label}
      className={cn(cell, 'group/quotes relative isolate flex touch-pan-y flex-col gap-6 overflow-hidden')}
      onPointerDown={(event) => {
        start.current = event.pointerType === 'mouse' ? null : event.clientX;
      }}
      onPointerUp={(event) => {
        const moved = start.current === null ? 0 : event.clientX - start.current;
        start.current = null;
        if (Math.abs(moved) > SWIPE) turn(moved < 0 ? 1 : -1);
      }}
    >
      {/* A wash of color from the corner, as in the cards around it. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(60%_140%_at_100%_0%,var(--color-violet-500),transparent_70%)] opacity-[0.16] dark:opacity-20"
      />

      {/* All of them in one cell, so it's as tall as the longest, and nothing below moves. */}
      <div className="grid w-full grid-cols-[minmax(0,1fr)]">
        {lines.map((line, index) => (
          <Slide key={line.lead} line={line} shown={index === shown} />
        ))}
      </div>

      <div className="-mx-2 -mb-2 flex flex-wrap items-center gap-1 lg:absolute lg:right-8 lg:bottom-8 lg:m-0 pointer-coarse:-mx-[calc(22px-0.5rem)] pointer-coarse:-mb-[calc(22px-0.5rem)] pointer-coarse:gap-0">
        <button type="button" aria-label={previous} onClick={() => turn(-1)} className={control}>
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        {/* A phone has no room for a 44px button per line: There the bars only show the place, and
            the arrows and a swipe turn the lines. Only the set on show runs its clock. */}
        <span aria-hidden="true" className="flex items-center gap-3 px-2 md:hidden">
          {lines.map((line, index) => (
            <Bar key={line.lead} current={index === shown} paused={paused} onEnd={() => turn(1)} />
          ))}
        </span>
        {lines.map((line, index) => (
          <button
            key={line.lead}
            type="button"
            aria-label={go(index + 1)}
            aria-current={index === shown || undefined}
            onClick={() => setShown(index)}
            className={cn(
              'flex h-8 min-w-6 cursor-pointer items-center justify-center rounded-full px-2 max-md:hidden pointer-coarse:h-[44px] pointer-coarse:min-w-[44px]',
              focusRing,
            )}
          >
            <Bar current={index === shown} paused={paused} onEnd={() => turn(1)} />
          </button>
        ))}
        <button type="button" aria-label={next} onClick={() => turn(1)} className={control}>
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={paused ? play : pause}
          onClick={() => setPaused((value) => !value)}
          className={cn(control, 'motion-reduce:hidden')}
        >
          {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
        </button>
      </div>
    </section>
  );
}
