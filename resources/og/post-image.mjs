/*
 * Renders a post's share image (1200x630 PNG) for Open Graph and Twitter cards.
 * Run by App\Support\PostImage: `node resources/og/post-image.mjs <output.png>`, with the
 * post's text as JSON on stdin ({ title, description, label, meta, site }).
 *
 * satori lays the card out (flexbox, like the site) and draws it as SVG; resvg turns the
 * SVG into a PNG. Fonts are the site's own, from the static @fontsource packages (satori
 * reads .woff but not the variable .woff2 files the site loads). Latin Extended carries
 * the Turkish letters. The site turns on Google Sans Flex's stylistic set 1 (its own "a");
 * satori applies no OpenType features, so withStylisticSet() bakes it into the font.
 */
import opentype from '@shuding/opentype.js';
import { Resvg } from '@resvg/resvg-js';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { inflateSync } from 'node:zlib';
import satori from 'satori';

const WIDTH = 1200;
const HEIGHT = 630;

// The site's dark theme (resources/css/app.css, .dark).
const BACKGROUND = '#0a0a0a';
const FOREGROUND = '#fafafa';
const MUTED = '#a1a1a1';
const BORDER = 'rgba(255, 255, 255, 0.1)';

const PADDING_X = 72;
const PADDING_Y = 64;

const SANS = 'Sans, Sans-ext';
const MONO = 'Mono, Mono-ext';

const require = createRequire(import.meta.url);

/**
 * One font entry per subset, each under its own family name ("Sans" and "Sans-ext"):
 * satori only falls back to another font through the CSS font-family list, so the
 * styles below name both ("Sans, Sans-ext").
 */
function fontFiles(pkg, family, weight, stylisticSet = null) {
  const dir = join(dirname(require.resolve(`${pkg}/package.json`)), 'files');
  return ['latin', 'latin-ext'].map((subset) => {
    const woff = readFileSync(join(dir, `${pkg.split('/')[1]}-${subset}-${weight}-normal.woff`));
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

/** An sfnt (TTF/OTF) file from its tables. Checksums are left at zero: satori does not read them. */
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
  const font = opentype.parse(woff.buffer.slice(woff.byteOffset, woff.byteOffset + woff.byteLength));
  const swaps = new Map((font.substitution.getFeature(feature, 'latn', 'dflt') ?? []).map(({ sub, by }) => [sub, by]));
  const mapping = new Map(
    Object.entries(font.tables.cmap.glyphIndexMap).map(([codePoint, glyph]) => [
      Number(codePoint),
      swaps.get(glyph) ?? glyph,
    ]),
  );

  const { flavor, tables } = woffTables(woff);
  tables.set('cmap', cmapTable(mapping));

  return sfnt(flavor, tables);
}

const fonts = [
  ...fontFiles('@fontsource/google-sans-flex', 'Sans', 300, 'ss01'),
  ...fontFiles('@fontsource/google-sans-flex', 'Sans', 500, 'ss01'),
  ...fontFiles('@fontsource/jetbrains-mono', 'Mono', 400),
];

/** A tiny hyperscript for satori's element objects. */
function h(type, style, ...children) {
  return { type, props: { style, children: children.length === 1 ? children[0] : children } };
}

/** Long titles step down in size so they stay within three lines. */
function titleSize(title) {
  if (title.length <= 32) return 84;
  if (title.length <= 56) return 72;
  if (title.length <= 90) return 60;
  return 52;
}

/** The site's mark ("//."), as in public/favicon.svg: light square, dark strokes. */
function logo(size) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${FOREGROUND}"/><path fill="${BACKGROUND}" d="M97.28 428.43 L135.14 428.43 L240.47 80.9 L203.09 80.9Z M222.51 428.43 L260.37 428.43 L365.7 80.9 L328.32 80.9Z"/><circle fill="${BACKGROUND}" cx="383.9" cy="400.28" r="30.82"/></svg>`;
  return {
    type: 'img',
    props: { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`, width: size, height: size },
  };
}

function card({ title, description, label, meta, site }) {
  return h(
    'div',
    {
      // satori adds padding to the size (content-box), so the box is the canvas minus it.
      width: WIDTH - 2 * PADDING_X,
      height: HEIGHT - 2 * PADDING_Y,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: `${PADDING_Y}px ${PADDING_X}px`,
      backgroundColor: BACKGROUND,
      // A faint grid, like graph paper, fading out towards the bottom right.
      backgroundImage: `linear-gradient(${BORDER} 1px, transparent 1px), linear-gradient(90deg, ${BORDER} 1px, transparent 1px)`,
      backgroundSize: '48px 48px',
      color: FOREGROUND,
      fontFamily: SANS,
    },
    // Header: the mark and wordmark, and where the post lives.
    h(
      'div',
      { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
      h(
        'div',
        { display: 'flex', alignItems: 'center', gap: 20 },
        logo(52),
        h('div', { fontSize: 34, fontWeight: 500, letterSpacing: '-0.02em' }, 'tedem'),
      ),
      h('div', { display: 'flex', fontFamily: MONO, fontSize: 24, color: MUTED }, label),
    ),
    // Body: title and description, on a solid panel so the grid stays behind them.
    h(
      'div',
      {
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
        width: WIDTH - 2 * PADDING_X,
        padding: '36px 40px',
        marginLeft: -40,
        backgroundColor: BACKGROUND,
        border: `1px solid ${BORDER}`,
      },
      h(
        'div',
        {
          fontSize: titleSize(title),
          fontWeight: 500,
          lineHeight: 1.08,
          letterSpacing: '-0.035em',
          display: 'block',
          lineClamp: 3,
        },
        title,
      ),
      h(
        'div',
        { fontSize: 28, fontWeight: 300, lineHeight: 1.4, color: MUTED, display: 'block', lineClamp: 2 },
        description,
      ),
    ),
    // Footer: author, date and reading time, and the address.
    h(
      'div',
      {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontFamily: MONO,
        fontSize: 24,
        color: MUTED,
      },
      h('div', { display: 'flex' }, meta),
      h('div', { display: 'flex', color: FOREGROUND }, site),
    ),
  );
}

const output = process.argv[2];
if (!output) {
  console.error('Usage: node resources/og/post-image.mjs <output.png> < post.json');
  process.exit(2);
}

const input = JSON.parse(readFileSync(0, 'utf8'));
const svg = await satori(card(input), { width: WIDTH, height: HEIGHT, fonts });
const png = new Resvg(svg, { fitTo: { mode: 'width', value: WIDTH } }).render().asPng();

// Written beside the target and renamed, so a request never reads a half-written file.
const temporary = `${output}.${process.pid}.tmp`;
writeFileSync(temporary, png);
renameSync(temporary, output);
