/*
 * Draws the share image of every page that has none of its own (home, about, projects, the
 * post list, contact…), once per language, into resources/images/og/site-<locale>.png.
 * Metadata (resources/js/components/site/metadata.tsx) imports them, so Vite gives each a
 * hashed address under /build and a new drawing reaches link previews under a new URL.
 *
 * Run `npm run images` after changing the copy below or the card (card.mjs). The text is
 * the home page's: the hero's heading and intro, and the role, home and focus of the
 * profile, taken from the site's own messages (Node strips their types on import).
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { card, h, SUBTLE, writeCard } from './card.mjs';

const root = join(dirname(new URL(import.meta.url).pathname), '../..');

/** NAME in content/profile.ts; that file pulls in React components, so it is read as text. */
function ownerName() {
  const source = readFileSync(join(root, 'resources/js/content/profile.ts'), 'utf8');
  const name = /export const NAME = '([^']+)';/.exec(source)?.[1];
  if (!name) throw new Error('NAME not found in resources/js/content/profile.ts');

  return name;
}

/** The address of the site, as the header of a post's card shows it. */
const SITE = 'tedem.dev';

const name = ownerName();
const directory = join(root, 'resources/images/og');
mkdirSync(directory, { recursive: true });

for (const locale of ['tr', 'en']) {
  const { default: t } = await import(join(root, `resources/js/i18n/messages/${locale}.ts`));
  const output = join(directory, `site-${locale}.png`);

  await writeCard(
    card({
      site: SITE,
      // The hero's heading: the greeting on its own line in full colour, the rest lighter.
      title: [
        h('div', { display: 'block' }, `${t.hero.greeting} ${name}.`),
        h('div', { display: 'block', color: SUBTLE }, t.hero.eyebrow),
      ],
      titleSize: 72,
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
