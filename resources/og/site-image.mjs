/*
 * Draws the share image of every page that has none of its own (home, about, projects, the
 * post list, contact...), once per language, into resources/images/og/site-<locale>.png.
 * Metadata (resources/js/components/site/metadata.tsx) imports them, so Vite gives each a
 * hashed address under /build, and a new drawing reaches link previews under a new URL.
 *
 * Run `npm run images` after changing the copy below, the card (card.mjs) or a product's
 * icon. The picture is the top of the home page: the hero's heading and intro, the products
 * on their shelf, and the role, home, and focus of the profile. The text comes from the
 * site's own messages (Node strips their types on import).
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { card, h, lights, SUBTLE, surface, writeCard } from './card.mjs';

const root = join(dirname(new URL(import.meta.url).pathname), '../..');

/** NAME in content/profile.ts; that file pulls in React components, so it's read as text. */
function ownerName() {
  const source = readFileSync(join(root, 'resources/js/content/profile.ts'), 'utf8');
  const name = /export const NAME = '([^']+)';/.exec(source)?.[1];
  if (!name) throw new Error('NAME not found in resources/js/content/profile.ts');

  return name;
}

/**
 * Every product's icon in the site's order, as data URIs; projects.ts is read as text too. The
 * renderer can't draw the site's WebP files, so each has the PNG it was made from beside it.
 */
function productIcons() {
  const source = readFileSync(join(root, 'resources/js/content/projects.ts'), 'utf8');
  const files = new Map(
    [...source.matchAll(/^import (\w+) from '@\/\.\.\/images\/(.+)';$/gm)].map(([, name, file]) => [name, file]),
  );
  const icons = [...source.matchAll(/^\s+icon: (\w+),$/gm)].map(([, name]) => files.get(name));
  if (icons.length === 0 || icons.includes(undefined)) {
    throw new Error('Product icons not found in resources/js/content/projects.ts');
  }

  return icons.map((icon) => {
    const file = icon.replace(/\.webp$/, '.png');
    const type = file.endsWith('.svg') ? 'svg+xml' : 'png';

    return `data:image/${type};base64,${readFileSync(join(root, 'resources/images', file)).toString('base64')}`;
  });
}

/** The home page's shelf (Shelf in hero.tsx): the icons in rows of four, lit by their colors. */
function shelf(icons) {
  const width = 430;
  const height = 262;

  return surface(
    {
      flexShrink: 0,
      boxSizing: 'border-box',
      width,
      height,
      borderRadius: 36,
      padding: 32,
      ...lights(width, height, [
        { x: 20, y: 10, r: 210, color: '#84a96b', opacity: 0.35 },
        { x: width - 10, y: 0, r: 210, color: '#0f766e', opacity: 0.3 },
        { x: width * 0.4, y: height + 20, r: 220, color: '#6366f1', opacity: 0.35 },
        { x: width, y: height, r: 190, color: '#10b981', opacity: 0.3 },
      ]),
    },
    h(
      'div',
      { display: 'flex', flexWrap: 'wrap', alignContent: 'space-between', justifyContent: 'space-between' },
      ...icons.map((src) => ({ type: 'img', props: { src, width: 88, height: 88 } })),
    ),
  );
}

/** The address of the site, as the header of a post's card shows it. */
const SITE = 'tedem.dev';

const name = ownerName();
const aside = shelf(productIcons());
const directory = join(root, 'resources/images/og');
mkdirSync(directory, { recursive: true });

for (const locale of ['tr', 'en']) {
  const { default: t } = await import(join(root, `resources/js/i18n/messages/${locale}.ts`));
  const output = join(directory, `site-${locale}.png`);

  await writeCard(
    card({
      site: SITE,
      // The hero's heading: the greeting on its own line in full color, the rest lighter.
      title: [
        h('div', { display: 'block' }, `${t.hero.greeting} ${name}.`),
        h('div', { display: 'block', color: SUBTLE }, t.hero.eyebrow),
      ],
      titleSize: 58,
      aside,
      lead: [h('span', {}, t.hero.intro)],
      details: [
        { label: t.aboutPage.role, value: t.profile.role },
        { label: t.aboutPage.basedIn, value: t.profile.location },
        { label: t.aboutPage.focus, value: t.profile.focus },
      ],
    }),
    output,
  );

  console.log(`Wrote ${output.slice(root.length + 1)}.`);
}
