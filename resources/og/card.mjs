/*
 * The share cards of the site (1200x630 PNG, for Open Graph and Twitter), as the site draws
 * its pages in the light theme: the header as a floating capsule of glass, a title and the
 * summary on the gray canvas, and a row of details on white cards. Used by post-image.mjs
 * (one card per post) and site-image.mjs (the card of every other page).
 *
 * satori lays the card out (flexbox, like the site) and draws it as SVG; resvg turns the
 * SVG into a PNG. Fonts are the site's own, from the static @fontsource packages (satori
 * reads .woff but not the variable .woff2 files the site loads). Latin Extended carries
 * the Turkish letters. Signs that they lack come from other fonts (FALLBACKS). The site
 * turns on Google Sans Flex's stylistic set 1 (its own "a"); satori applies no OpenType
 * features, so withStylisticSet() bakes it into the font.
 */
import opentype from '@shuding/opentype.js';
import { Resvg } from '@resvg/resvg-js';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { inflateSync } from 'node:zlib';
import satori from 'satori';

export const WIDTH = 1200;
export const HEIGHT = 630;

// The site's light theme (resources/css/app.css, `html:has(.site-root)`), in hex for resvg.
const BACKGROUND = '#f6f6f7'; // --background, oklch(0.972 0.002 286)
const SURFACE = '#ffffff'; // --surface
export const FOREGROUND = '#0a0a0a'; // --foreground, oklch(0.145 0 0)
export const MUTED = '#696969'; // --muted-foreground, oklch(0.52 0 0)
export const SUBTLE = '#868686'; // --subtle, oklch(0.62 0 0)
const EDGE = 'rgba(10, 10, 10, 0.06)'; // the hairline of the `card` utility
const MARK_BACKGROUND = '#171717'; // --accent-foreground, oklch(0.205 0 0)
const MARK_FOREGROUND = '#f5f5f5'; // --accent, oklch(0.97 0 0)

/** Space between the canvas's edge and the header and cards. */
const MARGIN = 40;
/** The floating header's height; its ends are half of it round. */
const HEADER = 76;
/** Space between the header or cards' edge and the text inside, which the title lines up with. */
const INSET = 28;
/** The gap between cards. */
const GAP = 16;

/** For what the site's font lacks: "₺", Greek, and Cyrillic from Inter, then arrows and signs, then emoji. */
const FALLBACKS = [
  { pkg: '@fontsource/inter', subsets: ['latin-ext', 'greek', 'cyrillic'], weights: [400, 500] },
  { pkg: '@fontsource/noto-sans-math', subsets: ['latin'], weights: [400] },
  { pkg: '@fontsource/noto-emoji', subsets: ['emoji'], weights: [500] },
];

const SANS = [
  'Sans',
  'Sans-ext',
  ...FALLBACKS.flatMap(({ pkg, subsets }) => subsets.map((subset) => familyOf(pkg, subset))),
].join(', ');

/** The lead's box: its width and its lines' height, in px and ems. */
const LEAD_WIDTH = 940;
const LEAD_LEADING = 1.45;
/** The lead's size on its own, and beside an aside. */
const LEAD_SIZE = 26;
const LEAD_SIZE_ASIDE = 22;

const require = createRequire(import.meta.url);

function familyOf(pkg, subset) {
  return `${pkg.split('/')[1]}-${subset}`;
}

/** One subset of a @fontsource package, in one weight. */
function woffFile(pkg, subset, weight) {
  const dir = join(dirname(require.resolve(`${pkg}/package.json`)), 'files');
  return readFileSync(join(dir, `${pkg.split('/')[1]}-${subset}-${weight}-normal.woff`));
}

/**
 * One font entry per subset, each under its own family name ("Sans" and "Sans-ext"):
 * satori only falls back to another font through the CSS font-family list, so the
 * styles below name both ("Sans, Sans-ext").
 */
function fontFiles(pkg, family, weight, stylisticSet = null) {
  return ['latin', 'latin-ext'].map((subset) => {
    const woff = woffFile(pkg, subset, weight);
    return {
      name: subset === 'latin' ? family : `${family}-ext`,
      weight,
      style: 'normal',
      data: stylisticSet ? withStylisticSet(woff, stylisticSet) : woff,
    };
  });
}

/** The table data of a WOFF 1.0 file, by tag, decompressed. */
function woffTables(woff) {
  const flavor = woff.readUInt32BE(4);
  const count = woff.readUInt16BE(12);
  const tables = new Map();

  for (let i = 0; i < count; i++) {
    const entry = 44 + i * 20;
    const tag = woff.toString('latin1', entry, entry + 4);
    const offset = woff.readUInt32BE(entry + 4);
    const compressed = woff.readUInt32BE(entry + 8);
    const length = woff.readUInt32BE(entry + 12);
    const data = woff.subarray(offset, offset + compressed);
    tables.set(tag, compressed < length ? inflateSync(data) : Buffer.from(data));
  }

  return { flavor, tables };
}

/** An sfnt (TTF/OTF) file from its tables. Checksums are left at zero: satori doesn't read them. */
function sfnt(flavor, tables) {
  // Tables are listed in byte order of their tags, as the sfnt spec asks.
  const tags = [...tables.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const header = Buffer.alloc(12 + tags.length * 16);
  const power = 2 ** Math.floor(Math.log2(tags.length));
  header.writeUInt32BE(flavor, 0);
  header.writeUInt16BE(tags.length, 4);
  header.writeUInt16BE(power * 16, 6);
  header.writeUInt16BE(Math.log2(power), 8);
  header.writeUInt16BE(tags.length * 16 - power * 16, 10);

  const bodies = [];
  let offset = header.length;
  tags.forEach((tag, i) => {
    const data = tables.get(tag);
    const record = 12 + i * 16;
    header.write(tag, record, 'latin1');
    header.writeUInt32BE(offset, record + 8);
    header.writeUInt32BE(data.length, record + 12);
    const padded = Buffer.alloc(Math.ceil(data.length / 4) * 4);
    data.copy(padded);
    bodies.push(padded);
    offset += padded.length;
  });

  return Buffer.concat([header, ...bodies]);
}

/** A cmap table with a single format 12 subtable (Windows, full Unicode) for the mapping. */
function cmapTable(mapping) {
  const codePoints = [...mapping.keys()].sort((a, b) => a - b);
  const subtable = Buffer.alloc(16 + codePoints.length * 12);
  subtable.writeUInt16BE(12, 0);
  subtable.writeUInt32BE(subtable.length, 4);
  subtable.writeUInt32BE(codePoints.length, 12);
  codePoints.forEach((codePoint, i) => {
    subtable.writeUInt32BE(codePoint, 16 + i * 12);
    subtable.writeUInt32BE(codePoint, 20 + i * 12);
    subtable.writeUInt32BE(mapping.get(codePoint), 24 + i * 12);
  });

  const header = Buffer.alloc(12);
  header.writeUInt16BE(1, 2);
  header.writeUInt16BE(3, 4);
  header.writeUInt16BE(10, 6);
  header.writeUInt32BE(12, 8);

  return Buffer.concat([header, subtable]);
}

/**
 * The font as an sfnt whose characters map straight to the glyphs a stylistic set picks
 * ("a" to Google Sans Flex's ss01 "a"), the way font-feature-settings would draw them.
 */
function withStylisticSet(woff, feature) {
  const font = parse(woff);
  const swaps = new Map((font.substitution.getFeature(feature, 'latn', 'dflt') ?? []).map(({ sub, by }) => [sub, by]));

  return withMapping(
    woff,
    glyphs(font).map(([codePoint, glyph]) => [codePoint, swaps.get(glyph) ?? glyph]),
  );
}

/**
 * A fallback font without ASCII: satori stays in a font as long as it can, so the space after an
 * emoji would come from the emoji font, where it's as wide as a picture.
 */
function withoutAscii(woff) {
  return withMapping(
    woff,
    glyphs(parse(woff)).filter(([codePoint]) => codePoint > 0x7f),
  );
}

function parse(woff) {
  return opentype.parse(woff.buffer.slice(woff.byteOffset, woff.byteOffset + woff.byteLength));
}

/** A font's characters and their glyphs, as [code point, glyph] pairs. */
function glyphs(font) {
  return Object.entries(font.tables.cmap.glyphIndexMap).map(([codePoint, glyph]) => [Number(codePoint), glyph]);
}

/** The font as an sfnt with other pairs of characters and glyphs. */
function withMapping(woff, pairs) {
  const { flavor, tables } = woffTables(woff);
  tables.set('cmap', cmapTable(new Map(pairs)));

  return sfnt(flavor, tables);
}

const fonts = [
  ...fontFiles('@fontsource/google-sans-flex', 'Sans', 400, 'ss01'),
  ...fontFiles('@fontsource/google-sans-flex', 'Sans', 500, 'ss01'),
  ...fontFiles('@fontsource/google-sans-flex', 'Sans', 600, 'ss01'),
  ...FALLBACKS.flatMap(({ pkg, subsets, weights }) =>
    subsets.flatMap((subset) =>
      weights.map((weight) => ({
        name: familyOf(pkg, subset),
        weight,
        style: 'normal',
        data: withoutAscii(woffFile(pkg, subset, weight)),
      })),
    ),
  ),
];

/**
 * The text without the signs that join, color, or frame emoji: satori would draw each as an
 * empty box, since it doesn't put the parts together.
 */
export function plainEmoji(text) {
  return text.replace(/\u200d|\u20e3|\ufe0e|\ufe0f|[\u{1f3fb}-\u{1f3ff}]/gu, '');
}

/** A tiny hyperscript for satori's element objects. */
export function h(type, style, ...children) {
  return { type, props: { style, children: children.length === 1 ? children[0] : children } };
}

/** Long titles step down in size so they stay within three lines. */
export function titleSize(title) {
  if (title.length <= 28) return 76;
  if (title.length <= 52) return 66;
  if (title.length <= 84) return 56;
  return 48;
}

/** The box the lead is set in, without its limits. */
function leadStyle(size) {
  return {
    width: LEAD_WIDTH,
    fontSize: size,
    fontWeight: 400,
    lineHeight: LEAD_LEADING,
    letterSpacing: '-0.01em',
    display: 'block',
  };
}

/** How many lines the lead takes: satori lays it out as it will on the card. */
async function leadLines(text) {
  const box = h('div', { ...leadStyle(LEAD_SIZE), fontFamily: SANS }, ...leadSpans(text));
  const svg = await satori(box, { width: LEAD_WIDTH, fonts });

  return Math.round(Number(/height="([\d.]+)"/.exec(svg)[1]) / (LEAD_SIZE * LEAD_LEADING));
}

/**
 * The summary for a card without an aside, two lines at most: A longer one is cut after a
 * word, with an ellipsis. Measured, since satori can't clamp text set in more than one color.
 */
export async function lead(text) {
  if ((await leadLines(text)) <= 2) return leadSpans(text);

  const words = text.split(/\s+/u);
  const cut = (count) =>
    `${words
      .slice(0, count)
      .join(' ')
      .replace(/[\s,;:.…-]+$/u, '')}...`;
  // The most words that fit: `low` always does, `high` never.
  let low = 1;
  let high = words.length;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if ((await leadLines(cut(middle))) <= 2) low = middle;
    else high = middle;
  }

  return leadSpans(cut(low));
}

/**
 * The summary's first sentence (or the part before a colon) in full color, the rest
 * muted, as the post page sets its lead (Lead in post.tsx).
 */
function leadSpans(text) {
  const match = /^(.+?[.!?:…])\s+(\S.*)$/su.exec(text);
  if (!match) return [h('span', { color: FOREGROUND }, text)];

  return [h('span', { color: FOREGROUND }, `${match[1]} `), h('span', {}, match[2])];
}

/** The header's round logo: "//." set in the page's type, as DraggableMark draws it. */
function logo(size) {
  return h(
    'div',
    {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: size,
      height: size,
      borderRadius: size / 2,
      backgroundColor: MARK_BACKGROUND,
      color: MARK_FOREGROUND,
      // The header's 14px in a 32px square.
      fontSize: size * (14 / 32),
      fontWeight: 400,
    },
    '//.',
  );
}

/** A white card on the canvas, as the `card` utility draws one. */
export function surface(style, ...children) {
  return h(
    'div',
    {
      display: 'flex',
      backgroundColor: SURFACE,
      border: `1px solid ${EDGE}`,
      borderRadius: 28,
      boxShadow: '0 12px 32px -18px rgba(0, 0, 0, 0.16)',
      ...style,
    },
    ...children,
  );
}

/**
 * Styles that light a box from behind with soft colors, `{ x, y, r, color, opacity }` each,
 * like the blurred icons behind the home page's shelf: radial gradients in an SVG.
 */
export function lights(width, height, spots) {
  const gradients = spots.map(
    ({ color, opacity }, i) =>
      `<radialGradient id="l${i}"><stop offset="0" stop-color="${color}" stop-opacity="${opacity}"/><stop offset="0.5" stop-color="${color}" stop-opacity="${opacity * 0.35}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`,
  );
  const circles = spots.map(({ x, y, r }, i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#l${i})"/>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${gradients.join('')}</defs>${circles.join('')}</svg>`;

  return {
    backgroundImage: `url(data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')})`,
    backgroundSize: `${width}px ${height}px`,
    backgroundRepeat: 'no-repeat',
  };
}

/** A labeled detail on a card of its own: the label above, the value under it. */
function detail({ label, value }) {
  return surface(
    { flexDirection: 'column', flexGrow: 1, gap: 8, padding: `18px ${INSET}px 20px` },
    h('div', { fontSize: 18, fontWeight: 500, color: MUTED }, label),
    h('div', { fontSize: 24, fontWeight: 500, letterSpacing: '-0.01em', color: FOREGROUND }, value),
  );
}

/**
 * The card: the floating header, a body, and a row of details.
 *
 *   site     the address on the right of the header
 *   eyebrow  a line above the title (the path back to the list), or null
 *   title    the title's text or elements, at `titleSize` px
 *   lead     the summary's elements (see lead()): two lines at most, three beside an aside
 *   aside    an element on the right of the title and summary, or null
 *   details  { label, value } pairs for the row at the bottom
 *   width, height  the canvas, 1200x630 unless another place asks for its own size
 */
export function card({
  site,
  eyebrow = null,
  title,
  titleSize: size,
  lead: summary,
  aside = null,
  details,
  width = WIDTH,
  height = HEIGHT,
}) {
  const leadSize = aside ? LEAD_SIZE_ASIDE : LEAD_SIZE;

  return h(
    'div',
    {
      width,
      height,
      display: 'flex',
      flexDirection: 'column',
      boxSizing: 'border-box',
      padding: MARGIN,
      backgroundColor: BACKGROUND,
      // Color for the header's glass to stand on.
      ...lights(width, height, [
        { x: width - 80, y: -40, r: 460, color: '#6366f1', opacity: 0.22 },
        { x: width - 520, y: -160, r: 380, color: '#10b981', opacity: 0.16 },
      ]),
      color: FOREGROUND,
      fontFamily: SANS,
    },
    // Header: the logo and wordmark, and the address, on glass.
    h(
      'div',
      {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
        boxSizing: 'border-box',
        height: HEADER,
        padding: `0 ${INSET}px 0 20px`,
        borderRadius: HEADER / 2,
        border: '1px solid rgba(10, 10, 10, 0.1)',
        backgroundColor: 'rgba(255, 255, 255, 0.6)',
        boxShadow: '0 10px 30px -14px rgba(0, 0, 0, 0.3)',
      },
      h(
        'div',
        { display: 'flex', alignItems: 'center', gap: 14 },
        logo(40),
        h('div', { fontSize: 26, fontWeight: 600, letterSpacing: '-0.02em' }, 'tedem'),
      ),
      h('div', { fontSize: 22, fontWeight: 500, color: MUTED }, site),
    ),
    h(
      'div',
      { display: 'flex', alignItems: 'center', flexGrow: 1, gap: 40, paddingLeft: INSET },
      // The eyebrow, the title, and the summary.
      h(
        'div',
        { display: 'flex', flexDirection: 'column', flexGrow: 1, flexShrink: 1, flexBasis: 0 },
        ...(eyebrow ? [eyebrow] : []),
        h(
          'div',
          {
            marginTop: eyebrow ? 20 : 0,
            maxWidth: 1000,
            fontSize: size,
            fontWeight: 500,
            lineHeight: 1.04,
            letterSpacing: '-0.045em',
            display: 'block',
            lineClamp: 3,
            textWrap: 'balance',
          },
          ...[title].flat(),
        ),
        h(
          'div',
          {
            ...leadStyle(leadSize),
            width: aside ? '100%' : LEAD_WIDTH,
            marginTop: 20,
            color: MUTED,
            // Cut at whole lines, even if a long word is left over.
            maxHeight: leadSize * LEAD_LEADING * (aside ? 3 : 2),
            overflow: 'hidden',
          },
          ...summary,
        ),
      ),
      ...(aside ? [aside] : []),
    ),
    // The details, each on its card.
    h('div', { display: 'flex', flexShrink: 0, gap: GAP }, ...details.map(detail)),
  );
}

/**
 * The card as a PNG file, written beside the target and renamed, so a request never reads
 * half of it. The size is the card's own (card()'s width and height).
 */
export async function writeCard(element, output, { width = WIDTH, height = HEIGHT } = {}) {
  const svg = await satori(element, { width, height, fonts });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng();

  const temporary = `${output}.${process.pid}.tmp`;
  writeFileSync(temporary, png);
  renameSync(temporary, output);
}
