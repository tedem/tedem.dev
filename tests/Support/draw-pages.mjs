// Draws pages for tests/Feature/DrawnPagesTest.php, as the server does for a visit. Reads a list
// of { name, page } from stdin, where "page" is what Laravel sends to the browser, and writes a
// list of { name, body, errors } to stdout. The components come from their source, so no build is
// needed. Of vite.config.ts only what drawing takes is here: Laravel's plugin would delete
// public/hot, which a running `npm run dev` needs, and the cache would be shared with it.
import { rmSync } from 'node:fs';
import { text } from 'node:stream/consumers';
import { fileURLToPath } from 'node:url';
import inertia from '@inertiajs/vite';
import react from '@vitejs/plugin-react';
import { createServer } from 'vite-plus';

const root = fileURLToPath(new URL('../../', import.meta.url));
const pages = JSON.parse(await text(process.stdin));

// A folder for this run alone: Two that fill the same one at once break each other.
const cacheDir = `${root}storage/framework/testing/vite-${process.pid}`;
process.on('exit', () => rmSync(cacheDir, { recursive: true, force: true }));

const vite = await createServer({
  root,
  configFile: false,
  envDir: false,
  appType: 'custom',
  logLevel: 'error',
  cacheDir,
  resolve: { alias: { '@': `${root}resources/js` } },
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  plugins: [inertia(), react({ compiler: true })],
});

const { default: draw } = await vite.ssrLoadModule('/resources/js/app.tsx');

const drawn = [];
let errors = [];

// React only writes to the console what doesn't stop it: a list without keys, a <div> in a <p>.
console.error = (...parts) => errors.push(parts.map(String).join(' '));

for (const { name, page } of pages) {
  errors = [];
  let body = '';

  try {
    ({ body } = await draw(page));
  } catch (error) {
    vite.ssrFixStacktrace(error);
    errors.push(error.stack ?? String(error));
  }

  drawn.push({ name, body, errors });
}

await vite.close();
process.stdout.write(JSON.stringify(drawn), () => process.exit());
