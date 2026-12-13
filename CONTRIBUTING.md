# Contributing

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/). `commitlint.config.js` checks most of the rules below on every commit: the form of the message, and from [`@tedem/commitlint-plugin-copyedit`](https://github.com/tedem/commitlint-plugin-copyedit) these:

- **The type fits the files:** a `docs` commit changes only Markdown or comments, a `test` commit only tests, a `chore` neither the app's code nor its tests, and so on, as [Choosing the type](#choosing-the-type) says. A commit that fails this is either the wrong type or two changes to split.
- **The subject starts with a verb:** from the plugin's list. A verb missing there is added to the `subject-starts-with-verb` rule's `add` option in `commitlint.config.js`, in the same commit.
- **Names keep their spelling,** from the plugin's list and this site's own names in `commitlint.config.js`; names that are also common words (React, Steam) are left out.
- **Code is in backticks:** file names, Artisan commands, calls, static members, variables and flags.
- **No commit hashes or "sync with", "upstream", "cherry-pick".**
- **A breaking change has both** the `!` and the `BREAKING CHANGE:` footer.

Some rules stay with whoever writes the message: which of `feat`, `fix`, `refactor` and `perf` fits, whether `style` is formatting only, whether code the plugin does not spot (package names, classes, environment variables, values) is in backticks, whether a body says something the diff cannot, and whether the rest of the subject reads well.

It reads the staged files. To check a message before staging, name the files of the commit:

```bash
echo "fix: keep product buttons aligned" | COMMIT_FILES="resources/js/pages/site/projects.tsx" npx commitlint
```

To check a commit already made, such as a message rewritten in history, name the commit; its own files and diffs are read:

```bash
git log -1 --format=%B 30db687 | COMMIT_REF=30db687 npx commitlint
```

```text
type: subject

Optional body: why the change was made, wrapped at 72 characters.

Optional-Footer: value
```

- **Header:** at most 50 characters. Most commits are the header alone.
- **Subject:** imperative mood ("add", not "added"), lowercase, no trailing period.
- **Names keep their spelling:** products and tools are written the way their makers write them, even mid-subject (Composer, PostgreSQL, Cloudflare, but npm and nginx).
- **Say what changed, not where it came from:** a change taken from upstream (a starter kit, another project) is described as this project's own change, without commit hashes or "sync with …" (`fix: keep encoded redirects and falsy db options`).
- **No articles:** leave out _a_, _an_ and _the_ ("fix: show toasts in admin area").
- **American English:** _color_, _center_, _behavior_, _gray_, _license_, _organize_, _canceled_, never _colour_, _centre_, _behaviour_, _grey_, _licence_, _organise_ or _cancelled_ ("fix: use ring color for default outlines"). The same goes for the body.
- **Code in backticks:** anything written exactly as it is typed or read in code (``feat: serve `robots.txt` per environment``):
  - file names, extensions, folders and paths: `robots.txt`, `.env`, `.blade.php`, `resources/js/`
  - package names: `laravel/fortify`, `lucide-react`
  - commands and scripts: `php artisan migrate`, `queue:work`, `npm run build`
  - functions, methods, classes and static members: `flush()`, `Post::query`, `PostController`
  - variables, environment variables, constants and config keys: `$post`, `APP_DEBUG`, `app.debug`
  - flags and options: `--force`
  - literal values, HTTP methods and status codes: `true`, `null`, `POST`, `404`
  - HTML elements, attributes and CSS classes: `<img>`, `alt`, `sr-only`
  - database tables and columns: `users`, `email_verified_at`
  - error messages copied from a log or the terminal
- **Not in backticks:** names of products, services and companies (Laravel, Cloudflare, npm as a tool, but `npm install` as a command), version numbers (^1.45.0) and URLs.
- **No scope:** `feat: …`, never `feat(admin): …`; the type and subject say enough for a project this size.
- **Breaking changes:** add `!` after the type (`feat!: ...`).

### Body and footer

Only when they add something the header and the diff cannot say; never to repeat the subject or list the changed files.

- **Body**, after a blank line, when the reason is not obvious: why this way and not another, a trade-off, a step someone has to take after pulling (run a command, set a variable), or a side effect worth knowing. Plain prose, wrapped at 72 characters.
- **Footer**, after a blank line, as `Token: value` lines (`BREAKING CHANGE` keeps its space):
  - `BREAKING CHANGE: …` says what breaks and how to move on, alongside the `!` in the header.
  - `Refs: #12`, `Closes: #12` link an issue.
  - `Co-authored-by: Name <email>` credits someone who wrote part of the change.

### Types

The [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) specification defines only `feat` and `fix`; the other types come from [`@commitlint/config-conventional`](https://github.com/conventional-changelog/commitlint/tree/master/%40commitlint/config-conventional), which this project extends, and before it from the [Angular commit guidelines](https://github.com/angular/angular/blob/main/contributing-docs/commit-message-guidelines.md). The table keeps their meaning; the notes under it say how it applies here.

| Type       | Use for                                                                                    |
| ---------- | ------------------------------------------------------------------------------------------ |
| `feat`     | New functionality, or a deliberate change to how the app behaves                           |
| `fix`      | A bug fix: the app did something wrong, or a value was wrong                               |
| `refactor` | A change to the app's code or tests that neither fixes a bug nor adds a feature            |
| `perf`     | A change to the app's code made for speed or lower resource use                            |
| `docs`     | Documentation only: `README.md`, `CONTRIBUTING.md`, `deploy/`, comments                    |
| `test`     | Tests only: new tests, or tests corrected, while the app's code stays as it is             |
| `style`    | Formatting only (whitespace, ordering, quotes), what Pint or `vp check --fix` would change |
| `build`    | Build system, bundler, asset pipeline and external dependencies (Composer, npm)            |
| `ci`       | Automation scripts and server configuration (deploy commands, nginx, systemd)              |
| `chore`    | Anything else that touches neither the app's code nor its tests: tooling and its config    |

### Choosing the type

The type follows what the change does, not which file it touches. Ask, in this order, and take the first answer that fits:

1. Does someone using the site get something new, or something different on purpose? `feat`
2. Did the app do something wrong before, and not now? `fix`
3. Is it the same behavior, only faster or lighter? `perf`
4. Is it the same behavior, in different code: renamed, moved, merged, split or removed? `refactor`
5. Is it only documentation, only tests, only formatting? `docs`, `test`, `style`
6. Is it how the app is built, its dependencies, or how it reaches the server? `build`, `ci`
7. Nothing above, and neither the app's code (`app/`, `bootstrap/`, `config/`, `database/`, `lang/`, `resources/`, `routes/`) nor its tests change? `chore`

#### `refactor` or `chore`

`@commitlint/config-conventional` describes `chore` as changes "that don't modify src or test files". So a commit that changes the app's code or tests is never a `chore`, however routine it feels:

- removing code nobody runs any more (an old command, a one-off migration, a transition note and its tests): `refactor`
- renaming tables, columns, classes or files without changing what the site does: `refactor`
- updating the settings of a tool that only checks the code (`phpstan.neon`, `rector.php`, `pint.json`, `commitlint.config.js`, `.editorconfig`): `chore`
- `.gitignore`, editor settings and local scripts used only while working on the project: `chore`

Removing something people still use (a page, a route, an Artisan command run on the server, an option) changes behavior: that is `feat`, with `!` and a `BREAKING CHANGE` footer when someone has to act on it.

#### `fix` or `ci`

A mistake in a deploy or server file (`deploy/`, `public/.htaccess`, a deploy command) takes the type of whom it reached, as in the [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) "bug fix for your application" and the common "bug fix for the user, not a fix to a build script":

- the site did something wrong for the people using it (pages timed out, the login page returned `502`): `fix`, whatever file it was in
- only getting the app onto the server went wrong (a deploy command failed, a script stopped halfway), and the site itself was fine: `ci`

#### Settings and the database

A value in `config/` or `.env.example` changes the app, so it takes the type of its effect:

- a new option or capability, or a deliberate change in behavior (another time zone, a shorter session): `feat`
- a value that was wrong (a cache lifetime, a redirect target): `fix`
- a value changed for speed: `perf`

Migrations work the same way: a table or column for something new is `feat`, one that repairs wrong data or a wrong constraint is `fix`, an index added for speed is `perf`, and renaming or reshaping the schema while the site keeps working as before is `refactor`. When a migration cannot be rolled back, the body says so and what to do first (take a backup).

#### One commit, one change

- When a change does two things (a fix and a refactor), split it into two commits. If it cannot be split, the type follows the main intent, and the body names the other part.
- Each commit stands on its own: the tests pass and the app runs at every commit, not only at the last one.
- `git mv` and `git rm` stage their change at once. Before committing part of the work, check `git diff --cached --stat` for renames and deletions that belong to the next commit, and move them out with `git restore --staged <path>`.

#### Pushed history stays

- The rules apply from the day they change. A commit that kept the rules of its day stays as it is when a rule is added or tightened later.
- A type or message found wrong after the push stays too; the next commit of that kind gets it right.
- Pushed history is rewritten only to take out what must not be there: a secret, personal data, or a file committed by mistake (a build, a dump). Rotate a leaked secret first, since a rewrite does not unpublish it.

### Examples

```text
feat: add contact page
fix: show flash toasts in admin area
feat: move login under /admin
feat: add XML sitemap
feat: add security headers
build: update npm dependencies
build: update Composer dependencies
chore: enable more Rector rules
ci: add server deploy commands
refactor: group admin and auth files by area
```

With a body or a footer:

```text
fix: count reads once per visitor per day

The hash now includes the day's key, so one visitor
reading twice in a day counts once, while the key's
daily rotation still keeps visitors anonymous.
```

```text
feat!: move admin area under /admin

BREAKING CHANGE: bookmarks to /dashboard stop working;
use /admin instead.
```
