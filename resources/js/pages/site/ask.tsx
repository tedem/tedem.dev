import askImageEn from '@/../images/og/ask-en.png';
import askImageTr from '@/../images/og/ask-tr.png';
import { Answers, PulledNote } from '@/components/site/ask/answers';
import { AskForm, type AskFormHandle } from '@/components/site/ask/form';
import { Jar, JAR_ROOM, type JarNote, noteColors } from '@/components/site/ask/jar';
import { cell, CellLabel, Cells } from '@/components/site/cells';
import { letterCard } from '@/components/site/contact-form';
import { GUTTER, PAGE_BOTTOM } from '@/components/site/container';
import { HomeSection } from '@/components/site/home/section';
import Metadata from '@/components/site/metadata';
import PageIntro from '@/components/site/page-intro';
import { Button } from '@/ui/button';
import { type Locale, useMessages } from '@/i18n';
import { playSound } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import type { AnsweredQuestion, NoteColor } from '@/types';
import { usePage } from '@inertiajs/react';
import { Check, Lightbulb, Shuffle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/*
 * /ask: anyone writes a question on a note and drops it into a jar; the owner answers it in the
 * admin, and the two come to the page together. The jar holds the answered ones, to pull one out
 * at random, and a few white notes with ideas. Under it are all the answers, and what happens to
 * a question. All copy comes from i18n/messages (`ask`), and every promise in it must stay true
 * of what the server does (App\Http\Controllers\Site\QuestionController).
 */

/** The page's own share image, per language. Drawn by resources/og/ask-image.mjs (`npm run images`). */
const SHARE_IMAGES: Record<Locale, string> = { tr: askImageTr, en: askImageEn };

/** White notes in the jar, more of them while they're all there is. */
const IDEAS = 3;
const IDEAS_ALONE = 5;

/** Milliseconds a pulled note takes to leave the jar (`jar-lift` in app.css), and a sent one to land. */
const LIFT = 750;
const DROP = 1300;

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** What the jar holds: the ideas at the bottom, then the answered questions, then what was sent just now. */
function useNotes(questions: readonly AnsweredQuestion[], sent: readonly NoteColor[]) {
  const ideas = questions.length === 0 ? IDEAS_ALONE : IDEAS;
  const room = Math.max(0, JAR_ROOM - ideas - sent.length);

  const notes: JarNote[] = [
    ...Array.from({ length: ideas }, () => 'idea' as const),
    ...questions.slice(0, room).map(({ color }) => color),
    ...sent,
  ];

  return { notes: notes.slice(-JAR_ROOM), ideas };
}

function Desk({ questions }: { questions: readonly AnsweredQuestion[] }) {
  const t = useMessages();
  const copy = t.ask.jar;
  const [color, setColor] = useState<NoteColor>('yellow');
  const [sent, setSent] = useState<NoteColor[]>([]);
  const [falling, setFalling] = useState(false);
  const [lifted, setLifted] = useState<number | null>(null);
  const [open, setOpen] = useState<AnsweredQuestion | null>(null);
  const last = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const form = useRef<AskFormHandle>(null);
  const puller = useRef<HTMLButtonElement>(null);
  const { notes, ideas } = useNotes(questions, sent);

  useEffect(() => () => clearTimeout(timer.current), []);

  /** Moves the jar, then does what comes after; at once for those who prefer less motion. */
  const after = (milliseconds: number, then: () => void) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(then, prefersStill() ? 0 : milliseconds);
  };

  /** Any answered question but the one pulled last. */
  const pick = () => {
    const others = questions.filter(({ id }) => id !== last.current);
    const from = others.length > 0 ? others : questions;
    const question = from[Math.floor(Math.random() * from.length)];
    last.current = question.id;

    return question;
  };

  const pull = () => {
    if (open || lifted !== null) return;
    const question = pick();
    const index = questions.indexOf(question);
    // One that isn't among those on show leaves as the last of them.
    setFalling(false);
    setLifted(Math.min(ideas + index, notes.length - 1));
    playSound('pop');
    after(LIFT, () => setOpen(question));
  };

  const liftIdea = () => {
    setFalling(false);
    setLifted(Math.floor(Math.random() * Math.min(ideas, notes.length)));
    after(LIFT, () => setLifted(null));
  };

  const drop = (paper: NoteColor) => {
    setLifted(null);
    setSent((papers) => [...papers, paper]);
    setFalling(true);
    after(DROP, () => {
      setFalling(false);
      playSound('thud');
    });
  };

  const empty = questions.length === 0;
  const press = empty ? () => form.current?.suggest() : pull;

  return (
    <div
      style={noteColors(color)}
      className={cn('letter grid gap-3 md:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]', GUTTER)}
    >
      <section className={cn(cell, letterCard)}>
        <AskForm ref={form} color={color} onColor={setColor} onIdea={liftIdea} onSent={drop} />
      </section>

      <section aria-labelledby="jar-title" className={cn(cell, 'relative isolate flex flex-col overflow-hidden')}>
        <span aria-hidden="true" className="ask-glow pointer-events-none absolute inset-0 -z-10" />
        <CellLabel>{copy.label}</CellLabel>
        {/* The same as the button under it, for a finger or a pointer; the keyboard has the button. */}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={press}
          className="my-8 flex flex-1 cursor-pointer items-center justify-center outline-none motion-safe:hover:animate-[jar-shake_500ms_ease-in-out]"
        >
          <Jar notes={notes} falling={falling} lifted={lifted} className="w-full max-w-64" />
        </button>
        <h2 id="jar-title" className="text-2xl/8 font-medium tracking-[-0.03em]">
          {copy.title(questions.length)}
        </h2>
        <p className="text-muted-foreground mt-3 text-sm/6 text-pretty">{empty ? copy.empty : copy.text}</p>
        <Button
          ref={puller}
          type="button"
          size="lg"
          variant="outline"
          className="mt-6 self-start max-sm:h-12"
          onClick={press}
        >
          {empty ? (
            <Lightbulb data-icon="inline-start" aria-hidden="true" />
          ) : (
            <Shuffle data-icon="inline-start" aria-hidden="true" />
          )}
          {empty ? copy.idea : copy.pull}
        </Button>
      </section>

      <PulledNote
        question={open}
        back={puller}
        onClose={() => {
          setOpen(null);
          setLifted(null);
        }}
        onAnother={questions.length > 1 ? () => setOpen(pick()) : undefined}
      />
    </div>
  );
}

/** What happens to a question, so nobody has to wonder. */
function Steps() {
  const copy = useMessages().ask.steps;

  return (
    <HomeSection id="steps" eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <Cells columns={copy.items.length} from="lg" as="ol">
        {copy.items.map(({ title, text }, index) => (
          <li key={title} className={cn(cell, 'flex flex-col gap-8')}>
            <span
              className="glass flex size-10 items-center justify-center rounded-full text-sm font-medium tabular-nums"
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <span>
              <span className="block text-lg font-medium tracking-[-0.02em]">{title}</span>
              <span className="text-muted-foreground mt-2 block text-sm/6 text-pretty">{text}</span>
            </span>
          </li>
        ))}
      </Cells>
    </HomeSection>
  );
}

export default function AskPage({ questions }: { questions: AnsweredQuestion[] }) {
  const { appUrl, locale } = usePage().props;
  const t = useMessages();
  const copy = t.ask;

  return (
    <>
      <Metadata
        title={t.nav.ask}
        description={copy.description}
        image={{
          url: new URL(SHARE_IMAGES[locale], appUrl).toString(),
          alt: `${copy.title} ${copy.promises.join('. ')}.`,
        }}
      />

      <PageIntro title={copy.title} lead={copy.description}>
        <ul role="list" className="flex flex-wrap gap-2">
          {copy.promises.map((promise) => (
            <li key={promise} className="chip glass min-h-8">
              <Check className="size-3 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              {promise}
            </li>
          ))}
        </ul>
      </PageIntro>

      <Desk questions={questions} />
      <Steps />
      <div className={PAGE_BOTTOM}>{questions.length > 0 && <Answers questions={questions} />}</div>
    </>
  );
}
