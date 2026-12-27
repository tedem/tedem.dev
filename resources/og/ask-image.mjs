/*
 * Draws the share image of the question page (/ask), once per language, into
 * resources/images/og/ask-<locale>.png. The page (resources/js/pages/site/ask.tsx) imports
 * them, so Vite gives each a hashed address under /build, as with the site's own image.
 *
 * Run `npm run images` after changing the page's title or promises, the jar, or the card
 * (card.mjs). The picture is the top of the page: its title and promises beside the question
 * jar, open, with a note on its way in. The text comes from the site's own messages (Node
 * strips their types on import).
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { card, FOREGROUND, h, MUTED, writeCard } from './card.mjs';

const root = join(dirname(new URL(import.meta.url).pathname), '../..');

/** The glass and the paper colors of the page's jar; jar.tsx is JSX, so it's read as text. */
function jarParts() {
  const source = readFileSync(join(root, 'resources/js/components/site/ask/jar.tsx'), 'utf8');
  const glass = /^const GLASS = '([^']+)';$/m.exec(source)?.[1];
  const looks = Object.fromEntries(
    [...source.matchAll(/^ {2}(\w+): \{ tint: '(#\w{6})', deep: '(#\w{6})' \},$/gm)].map(([, color, tint, deep]) => [
      color,
      { tint, deep },
    ]),
  );
  if (!glass || Object.keys(looks).length === 0) {
    throw new Error('Glass or note colors not found in resources/js/components/site/ask/jar.tsx');
  }

  return { glass, looks: { ...looks, idea: { tint: '#f8fafc', deep: '#475569' } } };
}

const { glass, looks } = jarParts();

/** A folded note around its own center, as Folded in jar.tsx draws it. */
function note(color, x, y, turn, scale = 1) {
  const look = looks[color];
  if (!look) throw new Error(`No note color "${color}" in resources/js/components/site/ask/jar.tsx`);
  const sign =
    color === 'idea'
      ? `<path d="M0 -10L3 -3L10 0L3 3L0 10L-3 3L-10 0L-3 -3Z" fill="${look.deep}"/>`
      : '<path d="M-6 -6Q-6 -12 0 -12T6 -6Q6 -2 0 1V5M0 11V11.5" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>';

  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">
    <rect x="-26" y="-26" width="52" height="52" rx="7" fill="${look.tint}" stroke="${look.deep}" stroke-opacity="0.45"/>
    <path d="M-26 -19Q-26 -26 -19 -26H19Q26 -26 26 -19L0 4Z" fill="#fff" fill-opacity="0.28"/>
    <path d="M-26 19V-19L0 4L26 -19V19Q26 26 19 26H-19Q-26 26 -26 19Z" fill="${look.deep}" fill-opacity="0.14"/>
    ${sign}
  </g>`;
}

/** The notes in the jar: color, place, and turn, from the bottom up. */
const PILE = [
  ['blue', 66, 352, -18],
  ['idea', 128, 357, 12],
  ['pink', 190, 352, -8],
  ['yellow', 252, 354, 20],
  ['green', 98, 312, 14],
  ['violet', 160, 314, -12],
  ['blue', 222, 310, 9],
  ['pink', 68, 272, -22],
  ['yellow', 129, 270, 7],
  ['idea', 191, 271, -15],
  ['green', 250, 268, 17],
  ['violet', 100, 229, 19],
  ['yellow', 218, 228, -10],
];

/** The jar with its lid lifted aside. It keeps its shape and colors from jar.tsx in the light theme. */
function jar(width) {
  const box = { x: -16, y: -100, width: 392, height: 508 };
  const height = Math.round((width * box.height) / box.width);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" fill="none">
    <defs>
      <radialGradient id="glow"><stop offset="0" stop-color="${looks.yellow.tint}" stop-opacity="0.3"/><stop offset="1" stop-color="${looks.yellow.tint}" stop-opacity="0"/></radialGradient>
      <radialGradient id="shadow"><stop offset="0" stop-color="#000" stop-opacity="0.26"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="170" cy="210" r="186" fill="url(#glow)"/>
    <ellipse cx="160" cy="392" rx="146" ry="14" fill="url(#shadow)"/>
    <path d="${glass}" fill="#fff" fill-opacity="0.45"/>
    ${PILE.map((lying) => note(...lying)).join('')}
    <path d="${glass}" fill="#fff" fill-opacity="0.1" stroke="${FOREGROUND}" stroke-opacity="0.28" stroke-width="2.5"/>
    <path d="M44 150V342" stroke="#fff" stroke-opacity="0.75" stroke-width="7" stroke-linecap="round"/>
    <path d="M58 138V170" stroke="#fff" stroke-opacity="0.75" stroke-width="5" stroke-linecap="round"/>
    <path d="M278 250V346" stroke="#fff" stroke-opacity="0.55" stroke-width="4" stroke-linecap="round"/>
    <rect x="66" y="58" width="188" height="16" rx="8" fill="#f6f6f7" stroke="${FOREGROUND}" stroke-opacity="0.28" stroke-width="2.5"/>
    <g transform="translate(62 -2) rotate(30 260 58)">
      <rect x="60" y="16" width="200" height="42" rx="14" fill="${looks.yellow.tint}"/>
      <rect x="60" y="16" width="200" height="15" rx="7.5" fill="#fff" fill-opacity="0.22"/>
      <path d="M84 36V50M108 36V50M132 36V50M156 36V50M180 36V50M204 36V50M228 36V50" stroke="#fff" stroke-opacity="0.28" stroke-width="3" stroke-linecap="round"/>
    </g>
    ${note('violet', 124, 6, -16, 1.2)}
  </svg>`;

  return picture(svg, width, height);
}

/** An SVG as an image element, which satori draws as it is. */
function picture(svg, width, height) {
  return {
    type: 'img',
    props: {
      src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`,
      width,
      height,
      style: { flexShrink: 0 },
    },
  };
}

/** A promise from under the page's title, with its check mark (emerald-700). */
function promise(text) {
  const check =
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#047857" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17L4 12"/></svg>';

  return h(
    'div',
    { display: 'flex', alignItems: 'center', gap: 14, height: 42, fontSize: 27, letterSpacing: '-0.01em' },
    picture(check, 24, 24),
    h('div', {}, text),
  );
}

const aside = jar(352);
const directory = join(root, 'resources/images/og');
mkdirSync(directory, { recursive: true });

for (const [locale, path] of [
  ['tr', 'ask'],
  ['en', 'en/ask'],
]) {
  const { default: t } = await import(join(root, `resources/js/i18n/messages/${locale}.ts`));
  const output = join(directory, `ask-${locale}.png`);

  await writeCard(
    card({
      site: `tedem.dev/${path}`,
      // The promises go with the title: The card keeps too little room for them as its summary.
      title: [
        h('div', { display: 'block' }, t.ask.title),
        h(
          'div',
          { display: 'flex', flexDirection: 'column', marginTop: 34, color: MUTED },
          ...t.ask.promises.map(promise),
        ),
      ],
      titleSize: 104,
      aside,
      lead: [],
      details: [],
    }),
    output,
  );

  console.log(`Wrote ${output.slice(root.length + 1)}.`);
}
