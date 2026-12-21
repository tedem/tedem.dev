import { useEffect, useState } from 'react';

/** How far below the top of the viewport a heading counts as "being read": under the sticky header. */
const READING_LINE = 160;

/**
 * Scrollspy for a table of contents: the id of the section being read, which is the last
 * one whose element has passed the reading line. With `lastAtBottom`, reaching the end of
 * the page marks the last section, since short final sections can never reach the line;
 * leave it off when other content (comments, say) follows the sections.
 */
export function useActiveSection(ids: readonly string[], { lastAtBottom = true } = {}) {
  const [active, setActive] = useState<string | undefined>(ids[0]);

  useEffect(() => {
    const update = () => {
      let current = ids[0];
      for (const id of ids) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= READING_LINE) current = id;
      }
      if (lastAtBottom && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = ids[ids.length - 1];
      }
      setActive(current);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [ids, lastAtBottom]);

  return active;
}

/**
 * How far the reader is through one section, as a whole percentage: 0 as it reaches the
 * reading line, 100 as the next one does. The last section (no `nextId`) ends with itself or
 * with the page, whichever comes first. Null until the section has reached the line.
 */
export function useSectionPercent(id: string, nextId?: string) {
  const [percent, setPercent] = useState<number | null>(null);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const section = document.getElementById(id)?.getBoundingClientRect();
      if (!section) return;
      const next = nextId ? document.getElementById(nextId)?.getBoundingClientRect() : undefined;
      const passed = READING_LINE - section.top;
      const left = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      const distance = Math.min((next?.top ?? section.bottom) - section.top, passed + left);
      if (passed < 0 && left > 4) {
        setPercent(null);
        return;
      }
      // Within a few pixels of the end of the page the last section counts as read (see above).
      const progress = left <= 4 || distance <= 0 ? 1 : Math.min(1, Math.max(0, passed / distance));
      setPercent(Math.round(progress * 100));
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
  }, [id, nextId]);

  return percent;
}
