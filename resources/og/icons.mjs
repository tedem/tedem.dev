/*
 * Draws the site's icons from its logo: the "//." square of the header (BrandMark in
 * resources/js/components/shared/brand-mark.tsx), set in Google Sans Flex like the page.
 * Run `npm run images` after changing the mark or its colors (it also draws the share
 * images of site-image.mjs); this script writes into public/:
 *
 *   favicon.svg           the tab icon, following the system's light or dark theme
 *   favicon.ico           16, 32, and 48 px, for browsers and tools that ask for /favicon.ico
 *   apple-touch-icon.png  180 px, for the home screen on iOS
 *   icon-192.png, icon-512.png  for site.webmanifest
 *   icon-maskable-512.png       for it too: fills its square, since Android cuts its own shape
 *
 * The glyphs are turned into paths with opentype.js, so the icons need no font to show. The
 * header sets the mark at 14px in a 32px square; an icon is seen far smaller than that, so
 * the mark is drawn a step larger and bolder here, centered on its ink rather than its line.
 * The square's corners are round as on the page, except where the system rounds them itself.
 */
import opentype from '@shuding/opentype.js';
import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const root = join(dirname(new URL(import.meta.url).pathname), '../..');

// The mark's colors in resources/css/app.css: --accent-foreground behind --accent, per theme.
export const MARK = {
  light: { background: '#171717', foreground: '#f5f5f5' }, // oklch(0.205 0 0), oklch(0.97 0 0)
  dark: { background: '#eeeeee', foreground: '#262626' }, // oklch(0.95 0 0), oklch(0.269 0 0)
};

const SIZE = 512;

/** The corners' radius as a share of the square, as BrandMark rounds them. */
const ROUNDING = 0.28;

/** Share of the square the glyphs' height takes (the header's is about 0.3). */
const INK_HEIGHT = 0.42;

/**
 * The box around a path's points. Curve handles count too, which is exact for these glyphs:
 * The slashes are straight, and the dot's handles sit on its box.
 */
function bounds(commands) {
  const xs = [];
  const ys = [];
  for (const command of commands) {
    for (const [x, y] of [
      [command.x, command.y],
      [command.x1, command.y1],
      [command.x2, command.y2],
    ]) {
      if (x !== undefined) xs.push(x);
      if (y !== undefined) ys.push(y);
    }
  }

  return { x1: Math.min(...xs), y1: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
}

/** The "//." of the logo as one SVG path, centered in a SIZE square. */
export function markPath() {
  const dir = join(dirname(require.resolve('@fontsource/google-sans-flex/package.json')), 'files');
  const woff = readFileSync(join(dir, 'google-sans-flex-latin-500-normal.woff'));
  const font = opentype.parse(woff.buffer.slice(woff.byteOffset, woff.byteOffset + woff.byteLength));

  // Lay it out at 1,000 units, measure the ink, then scale and move it to the middle.
  const probe = bounds(font.getPath('//.', 0, 0, 1000).commands);
  const scale = (SIZE * INK_HEIGHT) / (probe.y2 - probe.y1);
  const fontSize = 1000 * scale;
  const width = (probe.x2 - probe.x1) * scale;
  const height = (probe.y2 - probe.y1) * scale;
  const x = (SIZE - width) / 2 - probe.x1 * scale;
  const y = (SIZE - height) / 2 - probe.y1 * scale;

  return font.getPath('//.', x, y, fontSize).toPathData(2);
}

/**
 * The icon as SVG; with `themed`, it switches to the dark colors with the system, and
 * without `rounded` it fills its square to the corners.
 */
export function markSvg({ themed = false, rounded = true, extra = '' } = {}) {
  const { light, dark } = MARK;
  const style = themed
    ? `<style>.bg{fill:${light.background}}.fg{fill:${light.foreground}}@media (prefers-color-scheme:dark){.bg{fill:${dark.background}}.fg{fill:${dark.foreground}}}</style>`
    : `<style>.bg{fill:${light.background}}.fg{fill:${light.foreground}}</style>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">${style}<rect class="bg" width="${SIZE}" height="${SIZE}" rx="${rounded ? SIZE * ROUNDING : 0}"/><path class="fg" d="${markPath()}"/>${extra}</svg>\n`;
}

function png(svg, size) {
  return new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
}

/** An .ico holding PNG images (Vista and later read them), smallest first. */
function ico(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const entry = 6 + i * 16;
    header.writeUInt8(size >= 256 ? 0 : size, entry);
    header.writeUInt8(size >= 256 ? 0 : size, entry + 1);
    header.writeUInt16LE(1, entry + 4); // color planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });

  return Buffer.concat([header, ...images.map(({ data }) => data)]);
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const plain = markSvg();
  const out = (name) => join(root, 'public', name);

  writeFileSync(out('favicon.svg'), markSvg({ themed: true }));
  writeFileSync(out('favicon.ico'), ico([16, 32, 48].map((size) => ({ size, data: png(plain, size) }))));
  writeFileSync(out('apple-touch-icon.png'), png(markSvg({ rounded: false }), 180));
  writeFileSync(out('icon-192.png'), png(plain, 192));
  writeFileSync(out('icon-512.png'), png(plain, 512));
  writeFileSync(out('icon-maskable-512.png'), png(markSvg({ rounded: false }), 512));

  console.log('Wrote favicon.svg, favicon.ico, apple-touch-icon.png, and the icon-*.png files to public/.');
}
