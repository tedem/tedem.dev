import { noteColors, NoteMark } from '@/components/site/ask/jar';
import { cell, Cells } from '@/components/site/cells';
import { Linkified } from '@/components/site/comments';
import { GUTTER } from '@/components/site/container';
import { HomeSection } from '@/components/site/home/section';
import { Button } from '@/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/ui/dialog';
import { formatPostDate, useLocale, useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import type { AnsweredQuestion } from '@/types';
import { router } from '@inertiajs/react';
import { ArrowDown, Shuffle } from 'lucide-react';
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';

/*
 * The answered questions on /ask: a list, newest first, and one of them as the note pulled out
 * of the jar. Both texts are plain: React escapes them, and `whitespace-pre-line` keeps the line
 * breaks. Only the owner's answers get links.
 */

/**
 * How many are shown before the rest are asked for. The rest are on the page too, hidden, for
 * search engines, and without JavaScript all of them are shown.
 */
const SHOWN = 8;

/** What the browser's history keeps of the list, for the way back to it. */
const REMEMBER = 'all-answers';

/** A wash of the note's color from the corner, as in the home page's cards. */
const wash =
  'before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-[radial-gradient(80%_100%_at_100%_0%,var(--tint),transparent_70%)] before:opacity-[0.12] dark:before:opacity-[0.16]';

/** Who asked, and the day it was answered. */
function Byline({ question }: { question: AnsweredQuestion }) {
  const t = useMessages();
  const locale = useLocale();

  return (
    <>
      <bdi className="wrap-anywhere">{question.name ?? t.ask.anonymous}</bdi> ·{' '}
      <time dateTime={question.answeredAt}>{formatPostDate(question.answeredAt, locale)}</time>
    </>
  );
}

function Answer({ text }: { text: string }) {
  return (
    <p dir="auto" className="max-w-[34rem] text-base/7 break-words whitespace-pre-line">
      <Linkified text={text} rel="noopener noreferrer" />
    </p>
  );
}

function AnswerCard({ question, hidden }: { question: AnsweredQuestion; hidden: boolean }) {
  return (
    <li
      id={`question-${question.id}`}
      style={noteColors(question.color)}
      className={cn(
        cell,
        wash,
        'jump-target relative isolate flex flex-col gap-6 overflow-hidden',
        hidden && 'hidden noscript:flex',
      )}
    >
      <div className="flex items-start gap-4">
        <NoteMark color={question.color} className="size-10 shrink-0" />
        <div className="min-w-0">
          <h3 dir="auto" className="text-xl/7 font-medium tracking-[-0.02em] break-words whitespace-pre-line">
            {question.body}
          </h3>
          <p className="text-muted-foreground mt-2 text-xs font-medium">
            <Byline question={question} />
          </p>
        </div>
      </div>
      <div className="border-border border-t pt-6">
        <Answer text={question.answer} />
      </div>
    </li>
  );
}

export function Answers({ questions }: { questions: readonly AnsweredQuestion[] }) {
  const copy = useMessages().ask.answers;
  const [all, setAll] = useState(false);
  const restored = useRef(false);
  const left = all ? 0 : Math.max(0, questions.length - SHOWN);

  // Back from another page, the list is as long as it was before Inertia looks for the place it
  // was read at. Not as the first state: The server's page hides the rest.
  useLayoutEffect(() => {
    if (router.restore(REMEMBER) !== true) return;
    restored.current = true;
    setAll(true);
  }, []);

  // Once more when Inertia has the first page ready: It drops what was noted before that.
  useEffect(() => {
    if (!all) return;
    const note = () => router.remember(true, REMEMBER);
    note();

    return router.on('navigate', note);
  }, [all]);

  // A link from the answer's email may point at one that is still hidden. On the way back,
  // the reader has been there already.
  useEffect(() => {
    if (restored.current) return;
    const target = window.location.hash.slice(1);
    const index = questions.findIndex(({ id }) => `question-${id}` === target);
    if (index < SHOWN) return;

    const frame = requestAnimationFrame(() => {
      setAll(true);
      requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView());
    });

    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Only for the address the page was opened with.
  }, []);

  return (
    <HomeSection id="answers" eyebrow={copy.eyebrow} title={copy.title} description={copy.description}>
      <Cells columns={questions.length === 1 ? 1 : 2} from="lg" as="ul">
        {questions.map((question, index) => (
          <AnswerCard key={question.id} question={question} hidden={!all && index >= SHOWN} />
        ))}
      </Cells>
      {left > 0 && (
        <div className={cn('mt-6 flex justify-center noscript:hidden', GUTTER)}>
          <Button type="button" variant="outline" size="lg" onClick={() => setAll(true)}>
            {copy.more(left)}
            <ArrowDown data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      )}
    </HomeSection>
  );
}

/** The note pulled out of the jar, unfolded over the page. `onAnother` is left out when it's the only one. */
export function PulledNote({
  question,
  onClose,
  onAnother,
  back,
}: {
  question: AnsweredQuestion | null;
  onClose: () => void;
  onAnother?: () => void;
  /** Takes the focus once it's closed: The dialog has no trigger of its own to give it back to. */
  back: RefObject<HTMLElement | null>;
}) {
  const t = useMessages();

  return (
    <Dialog backCloses open={question !== null} onOpenChange={(open) => !open && onClose()}>
      {question && (
        <DialogContent
          closeLabel={t.common.close}
          // To the note itself, so it's read from its question and no button in it looks chosen.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            back.current?.focus();
          }}
          style={noteColors(question.color)}
          className={cn(wash, 'isolate max-h-[calc(100dvh-2rem)] overflow-x-hidden overflow-y-auto sm:max-w-xl md:p-8')}
        >
          {/* Keyed, so the next note unfolds anew and is read from its top. */}
          <div aria-live="polite" className="min-w-0">
            <div
              key={question.id}
              className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 motion-safe:slide-in-from-bottom-4 flex min-w-0 flex-col gap-6 duration-300"
            >
              <div>
                <NoteMark color={question.color} className="size-10" />
                <DialogTitle
                  dir="auto"
                  className="sideways:max-h-none mt-4 max-h-[30dvh] overflow-y-auto text-2xl/8 tracking-[-0.03em] break-words whitespace-pre-line"
                >
                  {question.body}
                </DialogTitle>
                <DialogDescription className="mt-3 text-xs font-medium">
                  <Byline question={question} />
                </DialogDescription>
              </div>
              {/* In the tab order, so a long answer can be scrolled with the keyboard. */}
              <div
                // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                tabIndex={0}
                role="region"
                aria-label={t.ask.answers.eyebrow}
                className="border-border focus-visible:outline-ring sideways:max-h-none max-h-[40dvh] overflow-y-auto border-t pt-6 outline-2 outline-offset-4 outline-transparent"
              >
                <Answer text={question.answer} />
              </div>
            </div>
          </div>
          {onAnother && (
            <Button type="button" variant="outline" size="lg" className="justify-self-start" onClick={onAnother}>
              <Shuffle data-icon="inline-start" aria-hidden="true" />
              {t.ask.jar.another}
            </Button>
          )}
        </DialogContent>
      )}
    </Dialog>
  );
}
