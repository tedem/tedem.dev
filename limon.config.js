// Git hooks, commit message rules and staged file checks, all run by Limon:
// https://github.com/tedem/limon#configure. CONTRIBUTING.md explains the message rules.
import { defineConfig } from '@tedem/limon';

export default defineConfig({
  commitMessage: {
    style: 'strict',
    rules: {
      // The names of this site's own products and of the platforms it links to.
      'names-spelled-by-makers': [2, 'always', { add: ['Settiny', 'Bluesky', 'WhatsApp', 'Instagram', 'RSS'] }],
      // A breaking change is marked by `!` after the type, a `BREAKING CHANGE:` footer, or both.
      'breaking-change-both': [0],
    },
  },

  // Before each commit: no keys or `.env` files, no conflict markers, no large files, and the
  // lock file goes with `package.json` or `composer.json`.
  secrets: true,
  conflicts: true,
  fileSize: '5 MB',
  lockfile: true,
  staged: {
    '**/*': ['vp check --fix'],
    '**/*.php': ['vendor/bin/rector process', 'vendor/bin/pint'],
  },

  // Checks that are too slow for every commit but must pass before code leaves this machine:
  // static analysis (PHP and TypeScript) and the test suite. Skip once with `git push --no-verify`.
  prePush: ['composer types:check', 'npm run types:check', 'php artisan test --compact'],

  // `npm run prepare` writes AGENTS.md and the like on this computer only; Git leaves them out.
  agents: true,
});
