import type { PostHeading } from '@/types';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

/** The lower edge of the site header, in px: above it a text has scrolled away. */
const HEADER_EDGE = 68;

/** How far below the top of the window a heading counts as "being read" (use-active-section.ts). */
const READING_LINE = 160;

/** Below lg only; from there on the post's sidebar has its contents. */
const NARROW = '(width < 64rem)';

type Reading = { reading: boolean; section: PostHeading | null };

/**
 * For a post's contents in the header: whether the reader is inside the text (its title has
 * scrolled away and its end has not come yet) and which section they are in, null before the
 * first. Measures at most once a frame and renders only on a change; `beforeToggle` runs just
 * before `reading` changes, while the header still looks as it did.
 */
export function useReadingSection(outline: readonly PostHeading[], beforeToggle: () => void): Reading {
  const [state, setState] = useState<Reading>({ reading: false, section: null });
  const latest = useRef(false);

  const change = useEffectEvent((reading: boolean, section: PostHeading | null) => {
    if (reading !== latest.current) beforeToggle();
    latest.current = reading;
    setState((last) => (last.reading === reading && last.section === section ? last : { reading, section }));
  });

  useEffect(() => {
    if (outline.length === 0) {
      change(false, null);
      return;
    }

    const narrow = window.matchMedia(NARROW);
    let frame = 0;

    const update = () => {
      frame = 0;
      const title = document.getElementById('post-title');
      const text = document.querySelector('.post-body');
      if (!narrow.matches || !title || !text) return change(false, null);

      const reading =
        title.getBoundingClientRect().bottom <= HEADER_EDGE && text.getBoundingClientRect().bottom > READING_LINE;
      const section = outline.findLast(({ id }) => {
        const heading = document.getElementById(id);
        return heading !== null && heading.getBoundingClientRect().top <= READING_LINE;
      });
      change(reading, section ?? null);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [outline]);

  return state;
}
