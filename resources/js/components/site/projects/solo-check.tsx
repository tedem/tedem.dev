import { AvenPrompt } from '@/components/site/aven-prompt';
import { useMessages } from '@/i18n';
import { useMotionStopped } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';

/*
 * Solo at work on its card, in a terminal set up with Aven: a commit whose staged files pass
 * and whose message is refused, then the same commit with the message put right. The lines are
 * the ones Solo prints (src/output.js and src/message-report.js in tedem/solo), so change
 * them with it. The screen starts on the refusal, which is also all that readers without
 * scripts or with less motion see; it plays only while on screen. It has no window around it:
 * Its color fills the positioned box it is put in.
 */

const VERSION = '0.4.0';
const FILES = 3;
const REFUSED = 'feat: add a dark theme.';
const PASSED = 'feat: add dark theme';

/** What Solo found in the refused message: what to do, and the rule's name. */
const PROBLEMS = [
  ['leave out the period at the end', 'subject-full-stop'],
  ['leave out articles (a, an, the), here "a": "add dark theme."', 'subject-no-articles'],
] as const;

/** Solo's purple, that of its picture; darker and lighter than it prints it, to be read on Aven's two grounds. */
const PURPLE = '[--solo:#6a3bb0] dark:[--solo:#b17aff]';

/** Solo's own spinner, a frame every 80 ms. */
const FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

/** How far a commit has come: typed up to a letter, checking the files, the message, or done;
 * "clearing" fades the screen before it starts over. */
type Stage = 'typing' | 'staged' | 'message' | 'done' | 'clearing';
type Moment = { second: boolean; stage: Stage; typed: number; ms: number };

const commandFor = (message: string) => `git commit -m "${message}"`;

/** One commit, moment by moment. The letters come at a hand's pace, a little unevenly. */
function moments(second: boolean, hold: number): Moment[] {
  const { length } = commandFor(second ? PASSED : REFUSED);

  return [
    ...Array.from({ length: length + 1 }, (_, typed) => ({
      second,
      stage: 'typing' as const,
      typed,
      ms: typed === 0 ? 900 : typed === length ? 550 : 36 + ((typed * 37) % 18),
    })),
    { second, stage: 'staged', typed: length, ms: 1300 },
    { second, stage: 'message', typed: length, ms: 650 },
    { second, stage: 'done', typed: length, ms: hold },
  ];
}

const FIRST = moments(false, 3600);
const SECOND = moments(true, 5000);
const SCRIPT: Moment[] = [...FIRST, ...SECOND, { ...SECOND[SECOND.length - 1], stage: 'clearing', ms: 500 }];
/** The refusal, where the screen starts. */
const START = FIRST.length - 1;

/** A line of output: It rises into place and fades in, each a moment after the one above. */
const rise = (order = 0) => ({
  className: 'animate-in fade-in slide-in-from-bottom-1.5 fill-mode-both duration-500 motion-reduce:animate-none',
  style: { animationDelay: `${order * 70}ms` } as CSSProperties,
});

function Spinner({ playing }: { playing: boolean }) {
  const stopped = useMotionStopped();
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (stopped || !playing) return;
    const timer = setInterval(() => setFrame((value) => (value + 1) % FRAMES.length), 80);
    return () => clearInterval(timer);
  }, [stopped, playing]);

  return <span className="text-(color:--term-yellow)">{FRAMES[frame]}</span>;
}

/** One check and how it went, in Solo's columns. */
function Row({
  mark,
  title,
  order,
  children,
}: {
  mark: ReactNode;
  title: string;
  order?: number;
  children?: ReactNode;
}) {
  const { className, style } = rise(order);

  return (
    <p className={cn('flex gap-[1ch] pl-[2ch]', className)} style={style}>
      <span className="w-[1ch] shrink-0">{mark}</span>
      <span className="w-[14ch] shrink-0 whitespace-nowrap">{title}</span>
      {children && (
        <span className="animate-in fade-in min-w-0 truncate pl-[1ch] text-(color:--term-dim) duration-500 motion-reduce:animate-none">
          {children}
        </span>
      )}
    </p>
  );
}

const good = (
  <span className="animate-in fade-in zoom-in-50 inline-block text-(color:--term-green) duration-300 motion-reduce:animate-none">
    ✓
  </span>
);
const bad = (
  <span className="animate-in fade-in zoom-in-50 inline-block text-(color:--term-red) duration-300 motion-reduce:animate-none">
    ✕
  </span>
);

/** The cursor: steady while typing, breathing while it waits. */
const Cursor = ({ waiting = false }: { waiting?: boolean }) => (
  <span className={cn('inline-block w-[1ch] bg-(color:--term-cursor)', waiting && 'motion-safe:animate-pulse')}>
    {'\u00a0'}
  </span>
);

/** A commit on the screen: the command as typed so far, then what Solo says. */
function Commit({ second, stage: at, typed, playing }: Omit<Moment, 'ms'> & { playing: boolean }) {
  const command = commandFor(second ? PASSED : REFUSED).slice(0, typed);
  const stage = at === 'clearing' ? 'done' : at;

  return (
    <>
      {/* One run of text, so a long command goes on at the left edge, as in a terminal. */}
      <div className="break-all whitespace-pre-wrap">
        {second && <span className="float-right pl-[2ch] text-(color:--term-red)">✗ 1</span>}
        <AvenPrompt name="shop" changes={FILES} code={second ? 1 : 0} />
        {/* A letter each, so that every one of them fades in as it's typed. */}
        {Array.from(command, (letter, index) => (
          <span
            key={index}
            className={cn(
              'animate-in fade-in duration-200 motion-reduce:animate-none',
              index < 3 && 'text-(color:--term-green)',
            )}
          >
            {letter}
          </span>
        ))}
        {stage === 'typing' && <Cursor waiting={typed === 0} />}
      </div>

      {stage !== 'typing' && (
        <div className="mt-[1lh]">
          <p className={cn('mb-[1lh] pl-[2ch]', rise().className)}>
            <span className="text-(color:--solo)">
              ● <b>Solo</b>
            </span>{' '}
            <span className="text-(color:--term-dim)">{VERSION}</span>
          </p>
          {stage === 'staged' ? (
            <Row mark={<Spinner playing={playing} />} title="Staged files" order={1} />
          ) : (
            <Row mark={good} title="Staged files" order={1}>
              2 commands, {second ? '1.2s' : '1.3s'}
            </Row>
          )}
          {stage === 'done' && (
            <Row mark={second ? good : bad} title="Commit message">
              {second ? PASSED : `${PROBLEMS.length} problems`}
            </Row>
          )}
        </div>
      )}

      {stage === 'done' && !second && (
        <div className="my-[1lh] pl-[4ch]">
          {PROBLEMS.map(([text, rule], index) => (
            <p key={rule} className={cn('flex gap-[1ch]', rise().className)} style={rise(index + 2).style}>
              {bad}
              {/* A rule's name goes to a line of its own when it doesn't fit, as Solo does. */}
              <span className="flex min-w-0 flex-wrap gap-x-[1ch]">
                {text} <span className="text-(color:--term-dim)">{rule}</span>
              </span>
            </p>
          ))}
          <p className={cn('mt-[1lh]', rise().className)} style={rise(5).style}>
            Edit and commit again:
          </p>
          <p className={cn('pl-[2ch] break-words text-(color:--solo)', rise().className)} style={rise(6).style}>
            git commit -e -F .git/COMMIT_EDITMSG
          </p>
        </div>
      )}

      {stage === 'done' && second && (
        <>
          <p className={cn('my-[1lh]', rise().className)} style={rise(3).style}>
            [main 7c41e0b] {PASSED}
            <br />
            {'\u00a0'}
            {FILES} files changed, 24 insertions(+), 2 deletions(-)
          </p>
          <div className={cn('flex', rise().className)} style={rise(6).style}>
            <AvenPrompt name="shop" changes={0} code={0} />
            <Cursor waiting />
          </div>
        </>
      )}
    </>
  );
}

export function SoloCheck({ className }: { className?: string }) {
  const t = useMessages();
  const [at, setAt] = useState(START);
  const [playing, setPlaying] = useState(false);
  const stopped = useMotionStopped();
  const started = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const lines = useRef<HTMLDivElement>(null);
  const moment = SCRIPT[at];

  // Plays while enough of it is on screen.
  useEffect(() => {
    const element = box.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver(([entry]) => setPlaying(entry.isIntersecting), { threshold: 0.4 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || stopped) return;
    // The first time from the first letter.
    if (!started.current) {
      started.current = true;
      setAt(0);
      return;
    }
    const timer = setTimeout(() => setAt((value) => (value + 1) % SCRIPT.length), SCRIPT[at].ms);
    return () => clearTimeout(timer);
  }, [playing, stopped, at]);

  // The newest line stays in view, as in any terminal, but the lines glide up to make room.
  useEffect(() => {
    if (!screen.current || !lines.current) return;
    const { offsetTop, offsetHeight, style } = lines.current;
    // Starting over, they are back at the top at once: The screen has just faded out.
    style.transition = at === 0 ? 'none' : 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)';
    style.transform = `translateY(${Math.min(0, screen.current.clientHeight - offsetTop - offsetHeight)}px)`;
  }, [at]);

  return (
    <div
      ref={box}
      role="img"
      aria-label={t.projects.soloCheck}
      className={cn(
        'aven font-mono text-[0.6875rem]/[1.125rem] text-(color:--term-fg) xl:text-xs/[1.1875rem]',
        PURPLE,
        className,
      )}
    >
      {/* The terminal's color, over all of the box this stands in. */}
      <div className="absolute inset-0 -z-10 bg-(color:--term-bg)" />
      {/* As tall as the refusal is, so that all of it is on the screen at once. */}
      <div
        ref={screen}
        className={cn(
          moment.stage === 'clearing' && 'opacity-0',
          'px-gutter relative h-[calc(13lh+2rem)] overflow-hidden pt-8 transition-opacity duration-400 max-sm:h-[calc(19lh+1.5rem)] max-sm:pt-6 md:px-8 lg:max-xl:h-[calc(15lh+2rem)] lg:max-xl:pr-6',
        )}
      >
        <div ref={lines}>
          {/* The first commit is one and the same while the second runs, so it doesn't come in again. */}
          <Commit
            key="first"
            second={false}
            stage={moment.second ? 'done' : moment.stage}
            typed={moment.second ? Infinity : moment.typed}
            playing={playing}
          />
          {moment.second && <Commit key="second" second stage={moment.stage} typed={moment.typed} playing={playing} />}
        </div>
      </div>
    </div>
  );
}
