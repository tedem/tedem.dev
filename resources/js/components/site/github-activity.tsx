import { LOCALES, useLocale, useMessages } from '@/i18n';
import { cn } from '@/lib/utils';
import type { GitHubContributions } from '@/types';
import { type CSSProperties, useEffect, useId, useMemo, useRef, useState } from 'react';

/*
 * The GitHub contribution calendar, drawn as GitHub draws it on a profile: a column per week,
 * Sunday at the top, a square per day in five greens, the months above, and Monday, Wednesday,
 * and Friday beside. Each square names its day and count on hover; to assistive tech the
 * whole calendar is one image with the year's total, as 371 squares read one by one help no one.
 * On a narrow screen it scrolls sideways and opens on the latest weeks.
 */

const DAY = 86_400_000;

/** One class per level, written out so Tailwind sees them. */
const LEVEL_CLASSES = [
  'bg-(--contribution-0)',
  'bg-(--contribution-1)',
  'bg-(--contribution-2)',
  'bg-(--contribution-3)',
  'bg-(--contribution-4)',
] as const;

/** The smallest square and the gap between squares, in pixels, as on GitHub. */
const SIZE = 10;
const GAP = 3;

/** A month's name is drawn only with this many weeks of room, so names never run together. */
const MONTH_MIN_WEEKS = 3;

function Square({
  level,
  title,
  className,
  style,
}: {
  level: number;
  title?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      title={title}
      style={style}
      className={cn('size-2.5 rounded-[2px]', LEVEL_CLASSES[level] ?? LEVEL_CLASSES[0], className)}
    />
  );
}

export function GitHubActivity({ calendar, className }: { calendar: GitHubContributions; className?: string }) {
  const t = useMessages();
  const locale = useLocale();
  const copy = t.projects.activity;
  const id = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);

  const { days, offset, weeks, months } = useMemo(() => {
    const intl = LOCALES[locale].intl;
    const dayFormat = new Intl.DateTimeFormat(intl, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
    const monthFormat = new Intl.DateTimeFormat(intl, { month: 'short', timeZone: 'UTC' });
    const start = Date.parse(`${calendar.start}T00:00:00Z`);
    // Empty places before the first day, so it sits on its weekday's row.
    const offset = new Date(start).getUTCDay();

    const days = calendar.counts.map((count, index) => {
      const date = new Date(start + index * DAY);

      return { count, level: calendar.levels[index] ?? 0, date, label: copy.day(count, dayFormat.format(date)) };
    });

    const weeks = Math.ceil((offset + days.length) / 7);

    // A month is named above the first week whose Sunday (or first day) falls in it.
    // A month too close to the next one (the partial month the year starts in) is left unnamed.
    const months: { week: number; name: string }[] = [];
    let previous: number | undefined;
    for (let week = 0; week < weeks; week++) {
      const day = days[Math.max(0, week * 7 - offset)];
      const month = day?.date.getUTCMonth();

      if (day && month !== previous) {
        const last = months.at(-1);
        if (last && week - last.week < MONTH_MIN_WEEKS) {
          months.pop();
        }
        months.push({ week, name: monthFormat.format(day.date) });
        previous = month;
      }
    }

    return { days, offset, weeks, months };
  }, [calendar, locale, copy]);

  // Open on the latest weeks when the calendar is wider than the screen; only then does it take the
  // focus, so that the arrow keys can move it in Safari too.
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    element.scrollLeft = element.scrollWidth;

    const observer = new ResizeObserver(() => setScrolls(element.scrollWidth > element.clientWidth));
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const total = new Intl.NumberFormat(LOCALES[locale].intl).format(calendar.total);

  return (
    <figure className={cn('flex flex-col gap-4', className)}>
      <figcaption id={id} className="text-sm font-medium tabular-nums">
        {copy.total(total)}
      </figcaption>

      <div
        ref={scroller}
        tabIndex={scrolls ? 0 : undefined}
        role={scrolls ? 'group' : undefined}
        aria-labelledby={scrolls ? id : undefined}
        className="overflow-x-auto pb-2"
      >
        {/* One grid: the weekday names in the first column, the month names in the first row,
            then a column per week. The weeks share the width, never narrower than SIZE. */}
        <div
          role="img"
          aria-label={copy.label(total)}
          className="text-muted-foreground grid text-xs/none"
          style={{ gridTemplateColumns: `auto repeat(${weeks}, minmax(${SIZE}px, 1fr))`, gap: GAP }}
        >
          {/* Each name spans its month's weeks; the last month, often only a week or two in,
              sets its name against the end instead of running past it. */}
          {months.map(({ week, name }, index) => {
            const next = months[index + 1]?.week ?? weeks;

            return (
              <span
                key={`${week}-${name}`}
                className={cn('pb-1.5 whitespace-nowrap', next - week < MONTH_MIN_WEEKS && 'justify-self-end')}
                style={{ gridColumn: `${week + 2} / ${next + 2}`, gridRow: 1 }}
              >
                {name}
              </span>
            );
          })}

          {/* Monday, Wednesday, and Friday, on GitHub's rows. No height of their own, as the text is
              taller than the smallest square and would make those rows higher than the others. */}
          {copy.weekdays.map((name, index) => (
            <span
              key={name}
              className="flex h-0 items-center self-center pr-2"
              style={{ gridColumn: 1, gridRow: index * 2 + 3 }}
            >
              {name}
            </span>
          ))}

          {days.map(({ level, label }, index) => (
            <Square
              key={index}
              level={level}
              title={label}
              className="aspect-square size-auto"
              style={{ gridColumn: Math.floor((offset + index) / 7) + 2, gridRow: ((offset + index) % 7) + 2 }}
            />
          ))}
        </div>
      </div>

      <div className="text-muted-foreground flex items-center gap-1 self-end text-xs" aria-hidden="true">
        <span className="mr-1">{copy.less}</span>
        {LEVEL_CLASSES.map((_, level) => (
          <Square key={level} level={level} />
        ))}
        <span className="ml-1">{copy.more}</span>
      </div>
    </figure>
  );
}
