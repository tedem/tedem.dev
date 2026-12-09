# Contributing

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/). `commitlint.config.js` enforces the rules below on every commit.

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
- **Code in backticks:** file names, functions, classes and commands (``feat: serve `robots.txt` per environment``).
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

| Type       | Use for                                                                   |
| ---------- | ------------------------------------------------------------------------- |
| `feat`     | New functionality, or a deliberate change to how the app behaves          |
| `fix`      | Bug fixes, a wrong value included                                         |
| `refactor` | Code restructuring without behaviour changes                              |
| `perf`     | Performance improvements                                                  |
| `docs`     | Documentation                                                             |
| `test`     | Tests                                                                     |
| `style`    | Formatting and style without logic changes                                |
| `build`    | Build system, compiler, bundler, asset pipeline and external dependencies |
| `ci`       | CI/CD configuration and scripts (deploy commands, server configs)         |
| `chore`    | Maintenance, tooling and their configuration, never what the app does     |

The type follows what the change does, not which file it touches. A value in `config/` or `.env.example` changes the app, so it takes the type of its effect:

- a new option or capability, or a deliberate change in behaviour (another time zone, a shorter session): `feat`
- a value that was wrong (a cache lifetime, a redirect target): `fix`
- a value changed for speed: `perf`

`chore` is for settings that change how the project is worked on and that visitors never feel: `phpstan.neon`, `rector.php`, `pint.json`, `commitlint.config.js`, `.editorconfig`.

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
