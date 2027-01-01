// Git hooks, commit message rules, and staged file checks, all run by Solo:
// https://github.com/tedem/solo#configure. The message rules are those CONTRIBUTING.md links to.
import { defineConfig } from '@tedem/solo';

export default defineConfig({
  commitMessage: {
    style: 'strict',
    rules: {
      // Solo knows the folders of a Laravel app. `public/` is added to them, since it has the icons
      // and the showcase pages that visitors see. `.gitattributes` may be `build`, since its
      // `export-ignore` lines say what is in the source archive.
      'type-fits-files': [2, 'always', { add: { app: ['public/**', '!public/.htaccess'], build: ['.gitattributes'] } }],
      // The names of this site's own products and of the platforms it links to.
      'names-spelled-by-makers': [
        2,
        'always',
        {
          add: [
            'Settiny',
            'Defter',
            'Verim',
            'Zipure',
            'Netwend',
            'Limon',
            'Solo',
            'Aven',
            'Bluesky',
            'WhatsApp',
            'Instagram',
            'RSS',
          ],
        },
      ],
    },
  },

  // Before each commit: no keys, passwords, or `.env` files, no conflict markers, no characters
  // in code that can't be seen, no `dd()` or `console.log` left behind, clean line ends, no names
  // that differ only in capitals (the server tells them apart, macOS doesn't) or that Windows
  // can't store, no large files, a lock file that fits `package.json` or `composer.json`, and a
  // real author's address. The push looks for secrets, conflict markers, and made-up addresses
  // once more.
  secrets: true,
  conflicts: true,
  invisible: true,
  debug: true,
  whitespace: true,
  fileNames: true,
  fileSize: '5 MB',
  lockfile: true,
  author: true,
  // One writing style in the lines a commit adds to Markdown and text files.
  text: { style: 'strict' },
  staged: {
    '**/*': ['vp check --fix'],
    '**/*.php': ['vendor/bin/rector process', 'vendor/bin/pint'],
  },

  // Checks that are too slow for every commit but must pass before code leaves this machine:
  // static analysis (PHP and TypeScript), the test suite, and the build, which would otherwise fail
  // for the first time on the server, with the site in maintenance mode.
  prePush: ['composer types:check', 'npm run types:check', 'php artisan test --compact', 'npm run build:ssr'],

  // Pushes go straight to `main`, which the server pulls from: Its history is never rewritten,
  // and has no merges, unfinished commits, unsigned commits, or refused messages.
  protect: { direct: true },
  history: true,
});
