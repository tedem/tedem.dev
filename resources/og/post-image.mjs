/*
 * Renders a post's share image (1200x630 PNG) for Open Graph and Twitter cards.
 * Run by App\Support\PostImage: `node resources/og/post-image.mjs <output.png>`, with the
 * post's text as JSON on stdin ({ title, description, section, code, details, site }).
 *
 * The card is the top of the post's own page: the path back to the list, the title, the
 * summary as a lead, and the details in a row (PostHeader in resources/js/pages/site/post.tsx).
 * The card itself is drawn by card.mjs.
 */
import { readFileSync } from 'node:fs';
import { card, h, lead, MUTED, plainEmoji, SUBTLE, titleSize, writeCard } from './card.mjs';

const output = process.argv[2];
if (!output) {
  console.error('Usage: node resources/og/post-image.mjs <output.png> < post.json');
  process.exit(2);
}

const { section, code, details, site, ...post } = JSON.parse(readFileSync(0, 'utf8'));
const title = plainEmoji(post.title);

await writeCard(
  card({
    site,
    eyebrow: h(
      'div',
      { display: 'flex', alignItems: 'center', gap: 12, fontSize: 21, fontWeight: 500 },
      h('div', { color: MUTED }, section),
      h('div', { color: SUBTLE }, '/'),
      h('div', { fontSize: 18 }, code),
    ),
    title,
    titleSize: titleSize(title),
    lead: await lead(plainEmoji(post.description)),
    details,
  }),
  output,
);
