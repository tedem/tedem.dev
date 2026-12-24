/*
 * Draws the image of the site's GitHub repository into .github/assets/social-preview.png:
 * the social preview GitHub shows when the repository is shared (uploaded by hand under
 * "Settings → General → Social preview"), and the picture at the top of README.md. The same
 * card as the site's share images (resources/og/card.mjs), at the 1280x640 GitHub asks for.
 *
 * Run `npm run images` after changing the copy below or the card; then upload the new file
 * on GitHub as well, since the social preview isn't read from the repository.
 */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { card, h, SUBTLE, writeCard } from '../../resources/og/card.mjs';

const root = join(dirname(new URL(import.meta.url).pathname), '../..');
const directory = join(root, '.github/assets');
const output = join(directory, 'social-preview.png');
const size = { width: 1280, height: 640 };

mkdirSync(directory, { recursive: true });

await writeCard(
  card({
    ...size,
    site: 'github.com/tedem/tedem.dev',
    title: [
      h('div', { display: 'block' }, 'tedem.dev'),
      h('div', { display: 'block', color: SUBTLE }, 'The code behind my website.'),
    ],
    titleSize: 72,
    lead: [
      h(
        'span',
        {},
        'Turkish and English pages, a Markdown blog, my products, and an admin area, all rendered on the server.',
      ),
    ],
    details: [
      { label: 'Backend', value: 'Laravel 13' },
      { label: 'Frontend', value: 'Inertia 3 and React 19' },
      { label: 'Styling', value: 'Tailwind CSS 4' },
      { label: 'Tests', value: 'Pest' },
    ],
  }),
  output,
  size,
);

console.log(`Wrote ${output.slice(root.length + 1)}.`);
