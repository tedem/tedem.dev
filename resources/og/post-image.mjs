/*
 * Renders a post's share image (1200x630 PNG) for Open Graph and Twitter cards.
 * Run by App\Support\PostImage: `node resources/og/post-image.mjs <output.png>`, with the
 * post's text as JSON on stdin ({ title, description, label, meta, site }).
 *
 * satori lays the card out (flexbox, like the site) and draws it as SVG; resvg turns the
 * SVG into a PNG. Fonts are the site's own, from the static @fontsource packages (satori
 * reads .woff but not the variable .woff2 files the site loads). Latin Extended carries
 * the Turkish letters.
 */
import { Resvg } from '@resvg/resvg-js';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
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
function fontFiles(pkg, family, weight) {
  const dir = join(dirname(require.resolve(`${pkg}/package.json`)), 'files');
  return ['latin', 'latin-ext'].map((subset) => ({
    name: subset === 'latin' ? family : `${family}-ext`,
    weight,
    style: 'normal',
    data: readFileSync(join(dir, `${pkg.split('/')[1]}-${subset}-${weight}-normal.woff`)),
  }));
}

const fonts = [
  ...fontFiles('@fontsource/google-sans-flex', 'Sans', 300),
  ...fontFiles('@fontsource/google-sans-flex', 'Sans', 500),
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
