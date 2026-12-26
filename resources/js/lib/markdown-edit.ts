/*
 * Markdown formatting for a plain textarea, as pure functions: Each takes the text and the
 * selection and returns one edit (replace `from`..`to` with `insert`, then select
 * `select`). The editor applies it as a single native insertion, so Cmd/Ctrl+Z undoes a
 * button press in one step, like typing.
 */

export type Selection = { value: string; start: number; end: number };

export type Edit = { from: number; to: number; insert: string; select: [number, number] };

/**
 * Wraps the selection in `before` and `after` (**bold**, _italic_, `code`), or unwraps it
 * when it's wrapped already. With nothing selected, inserts a placeholder and selects it,
 * so typing replaces it.
 */
export function wrap({ value, start, end }: Selection, before: string, after: string, placeholder: string): Edit {
  const selected = value.slice(start, end);

  // Markers just outside the selection: **|bold|** -> bold.
  if (value.slice(start - before.length, start) === before && value.slice(end, end + after.length) === after) {
    return {
      from: start - before.length,
      to: end + after.length,
      insert: selected,
      select: [start - before.length, end - before.length],
    };
  }

  // Markers inside the selection: |**bold**| -> bold.
  if (selected.length >= before.length + after.length && selected.startsWith(before) && selected.endsWith(after)) {
    const inner = selected.slice(before.length, selected.length - after.length);

    return { from: start, to: end, insert: inner, select: [start, start + inner.length] };
  }

  // Spaces stay outside the markers: "**word** " renders, "**word **" doesn't.
  const { lead, core, trail } = splitSpaces(selected, placeholder);
  const coreStart = start + lead.length + before.length;

  return {
    from: start,
    to: end,
    insert: lead + before + core + after + trail,
    select: [coreStart, coreStart + core.length],
  };
}

/** A selection's own text and the spaces around it; a placeholder where it has no text. */
function splitSpaces(selected: string, placeholder: string) {
  const core = selected.trim();
  if (core === '') return { lead: selected, core: placeholder, trail: '' };

  const from = selected.indexOf(core);

  return { lead: selected.slice(0, from), core, trail: selected.slice(from + core.length) };
}

/** A letter, a digit, or "_", next to which "_" is a character like any other. */
const WORD_END = /[\p{L}\p{N}_]$/u;
const WORD_START = /^[\p{L}\p{N}_]/u;

/**
 * Italic, with "_" around whole words and "*" within one ("un*believ*able"), where "_" doesn't
 * work. Takes away either.
 */
export function italic(selection: Selection): Edit {
  const { value, start, end } = selection;
  const selected = value.slice(start, end);
  const stars = (text: string, pattern: RegExp) => pattern.exec(text)?.[0].length ?? 0;
  // One star is italic, two are bold, and three are both.
  const italicStars = (left: number, right: number) => left % 2 === 1 && right % 2 === 1;

  const outside = italicStars(stars(value.slice(0, start), /\*+$/), stars(value.slice(end), /^\*+/));
  // One run from end to end, not "*a* and *b*": no single star and no space at the ends within it.
  const inner = selected.slice(1, -1);
  const inside =
    inner !== '' &&
    italicStars(stars(selected, /^\*+/), stars(selected, /\*+$/)) &&
    inner.trim() === inner &&
    (inner.match(/\*+/g) ?? []).every((run) => run.length % 2 === 0);
  if (outside || inside) return wrap(selection, '*', '*', 'italic text');

  const { lead, trail } = splitSpaces(selected, '');
  const inWord = WORD_END.test(value.slice(0, start + lead.length)) || WORD_START.test(value.slice(end - trail.length));
  // "_|word|_" is to be unwrapped, not in a word.
  const wrapped = value[start - 1] === '_' && value[end] === '_';

  return inWord && !wrapped ? wrap(selection, '*', '*', 'italic text') : wrap(selection, '_', '_', 'italic text');
}

/** Start of the line holding `index`, and end of the line holding `end`. */
function lineBounds(value: string, start: number, end: number) {
  const from = value.lastIndexOf('\n', start - 1) + 1;
  // A selection ending right after a newline doesn't take in the next line.
  const last = end > start && value[end - 1] === '\n' ? end - 1 : end;
  const newline = value.indexOf('\n', last);

  return { from, to: newline === -1 ? value.length : newline };
}

/** Matches any list, task, or quote marker at the start of a line, with its indent. */
const LINE_MARKER = /^(\s*)(?:[-*+] \[[ xX]\] |[-*+] |\d+[.)] |> ?)/;

const HEADING_MARKER = /^\s*#{1,6} /;

export type LineStyle = 'bullet' | 'number' | 'task' | 'quote' | 'h2' | 'h3';

const PREFIX: Record<Exclude<LineStyle, 'number'>, string> = {
  bullet: '- ',
  task: '- [ ] ',
  quote: '> ',
  h2: '## ',
  h3: '### ',
};

const MATCHES: Record<LineStyle, RegExp> = {
  bullet: /^(\s*)[-*+] (?!\[[ xX]\] )/,
  number: /^(\s*)\d+[.)] /,
  task: /^(\s*)[-*+] \[[ xX]\] /,
  quote: /^(\s*)> ?/,
  h2: /^()## /,
  h3: /^()### /,
};

/**
 * Turns every selected line into a list item, task, quote, or heading, or back into plain
 * text when they all are one already. Another marker on a line is swapped, not stacked:
 * A bullet becomes a numbered item or a heading, an h2 becomes an h3. Only a quote keeps a
 * heading in it.
 */
export function toggleLines({ value, start, end }: Selection, style: LineStyle): Edit {
  const { from, to } = lineBounds(value, start, end);
  const lines = value.slice(from, to).split('\n');
  const content = lines.filter((line) => line.trim() !== '');
  const remove = content.length > 0 && content.every((line) => MATCHES[style].test(line));

  let number = 0;
  const next = lines.map((line) => {
    if (remove) return line.replace(MATCHES[style], '$1');
    if (line.trim() === '' && lines.length > 1) return line;

    if (style === 'h2' || style === 'h3') {
      return PREFIX[style] + line.replace(LINE_MARKER, '').replace(HEADING_MARKER, '').trimStart();
    }

    const [, indent = ''] = LINE_MARKER.exec(line) ?? /^(\s*)/.exec(line) ?? [];
    const unmarked = line.replace(LINE_MARKER, '').trimStart();
    const text = style === 'quote' ? unmarked : unmarked.replace(HEADING_MARKER, '');
    number += 1;

    return indent + (style === 'number' ? `${number}. ` : PREFIX[style]) + text;
  });

  const insert = next.join('\n');

  // One line and nothing selected: Keep the caret where it was in the text, after the marker.
  if (start === end && lines.length === 1) {
    const marker = remove ? 0 : ((LINE_MARKER.exec(insert) ?? HEADING_MARKER.exec(insert))?.[0].length ?? 0);
    const caret = Math.max(from + marker, start + insert.length - (to - from));

    return { from, to, insert, select: [caret, caret] };
  }

  return { from, to, insert, select: [from, from + insert.length] };
}

/**
 * Puts a block (code fence, table, divider) on lines of its own, with a blank line before
 * and after it, as Markdown needs. `caret` is where the selection goes, within `block`.
 */
export function insertBlock({ value, start, end }: Selection, block: string, caret: [number, number]): Edit {
  const before = value.slice(0, start);
  const after = value.slice(end);
  const lead = before === '' ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const trail = after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const offset = start + lead.length;

  return {
    from: start,
    to: end,
    insert: lead + block + trail,
    select: [offset + caret[0], offset + caret[1]],
  };
}

/**
 * A fenced code block around the selection; the caret waits after ``` for the language. The
 * fence is longer than any in the code, which would end the block.
 */
export function codeBlock(selection: Selection): Edit {
  const code = selection.value.slice(selection.start, selection.end).replace(/\n$/, '');

  const longest = Math.max(2, ...(code.match(/`{3,}/g) ?? []).map((run) => run.length));
  const fence = '`'.repeat(longest + 1);

  return insertBlock(selection, `${fence}\n${code}\n${fence}`, [fence.length, fence.length]);
}

const URL_LIKE = /^(https?:\/\/|mailto:|\/|#)\S*$/;

/**
 * A link. Selected text becomes the label, and "url" is selected to be typed over; a selected
 * address becomes the target, and the caret goes into the empty label.
 */
export function link({ value, start, end }: Selection): Edit {
  const { lead, core, trail } = splitSpaces(value.slice(start, end), '');
  // Where the label starts, after "[". The spaces stay around the link.
  const label = start + lead.length + 1;

  if (URL_LIKE.test(core)) {
    return { from: start, to: end, insert: `${lead}[](${core})${trail}`, select: [label, label] };
  }

  if (core === '') return { from: start, to: end, insert: `${lead}[text](url)`, select: [label, label + 4] };

  const url = label + core.length + 2;

  return { from: start, to: end, insert: `${lead}[${core}](url)${trail}`, select: [url, url + 3] };
}

/** A small table to fill in; the first header cell is selected. */
export function table(selection: Selection): Edit {
  return insertBlock(selection, '| Column | Column |\n| ------ | ------ |\n| Cell   | Cell   |', [2, 8]);
}

export function divider(selection: Selection): Edit {
  return insertBlock(selection, '---', [3, 3]);
}

/** Whether a line, given where it starts, is inside a fenced code block. */
function inCodeBlock(value: string, lineStart: number) {
  let open: string | null = null;

  for (const line of value.slice(0, lineStart).split('\n').slice(0, -1)) {
    // A fence can be in a quote or a list item too.
    const [, fence, rest] = /^[\s>]*(?:(?:[-*+]|\d+[.)]) +)?(`{3,}|~{3,})(.*)$/.exec(line) ?? [];
    if (!fence) continue;

    if (open === null) {
      // "```code```" on one line is inline code.
      if (fence[0] === '~' || !rest.includes('`')) open = fence;
    } else if (fence[0] === open[0] && fence.length >= open.length && rest.trim() === '') {
      open = null;
    }
  }

  return open !== null;
}

/**
 * Enter inside a list, task list, or quote starts the next item ("2. " after "1. ", an
 * unchecked box after a task). Enter on an empty item ends the list instead. Returns null
 * when Enter should do what it always does, as in a code block.
 */
export function continueList({ value, start, end }: Selection): Edit | null {
  if (start !== end) return null;

  const from = value.lastIndexOf('\n', start - 1) + 1;
  const line = value.slice(from, start);
  const match = /^(\s*)(?:([-*+]) \[[ xX]\] |([-*+]) |(\d+)([.)]) |(>) ?)/.exec(line);

  if (!match || inCodeBlock(value, from)) return null;

  const lineEnd = value.indexOf('\n', start);
  const rest = value.slice(start, lineEnd === -1 ? undefined : lineEnd);

  // An empty item: Take the marker away and leave an empty line.
  if (line.slice(match[0].length).trim() === '' && rest.trim() === '') {
    return { from, to: start, insert: '', select: [from, from] };
  }

  const [, indent, task, bullet, number, delimiter, quote] = match;
  const marker = task
    ? `${task} [ ] `
    : bullet
      ? `${bullet} `
      : number
        ? `${Number(number) + 1}${delimiter} `
        : `${quote} `;
  const insert = '\n' + indent + marker;

  return { from: start, to: end, insert, select: [start + insert.length, start + insert.length] };
}
