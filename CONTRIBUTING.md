# Contributing

The [shared contributing rules](https://github.com/tedem/.github/blob/main/CONTRIBUTING.md) hold here: signing, commit messages, writing style, types, branches, and pull requests. This file adds only what this site needs.

- **Way of working:** straight to `main`. The site is live, so work that would cause trouble half-finished is done on a branch.
- **Releases:** none. The site goes live from `main`, as [deploy/README.md](deploy/README.md) describes, so it has no versions, tags, or release notes.

## Setup

[README.md](README.md) explains the installation and lists the checks. `composer setup` also sets up the Git hooks (with `npm run prepare`), which [Solo](https://github.com/tedem/solo) runs as `solo.config.js` sets them:

- **pre-commit:** looks for secrets, conflict markers, invisible characters, debug leftovers, whitespace, file names that clash or that Windows can't store, large files, a lock file that is missing or doesn't fit, and a made-up author's address, and checks the writing style of Markdown and text files. Then it formats the staged files and runs Rector and Pint on the PHP ones.
- **commit-msg:** checks the message
- **pre-push:** stops a push that rewrites `main`, looks once more for secrets, conflict markers, and made-up addresses, and for merges, unfinished or unsigned commits, and refused messages, then runs PHPStan, TypeScript, the tests, and a build

## Commit messages

To check a message before staging, name the files of the commit:

```bash
echo "fix: keep product buttons aligned" | COMMIT_FILES="resources/js/pages/site/projects.tsx" npx solo commit-msg
```

To check commits already made, each with its own files, name the first and the last:

```bash
npx solo commit-msg --from origin/main --to HEAD
```

A verb or a name the rules don't know is added in `solo.config.js` (`subject-starts-with-verb` or `names-spelled-by-makers`, `add`) in the commit that first needs it.

Solo can't see everything. Whoever writes the message still checks that the type fits the effect, that a package is added, updated, or removed in a `build` commit of its own, and that the subject has no filler.

### Choosing the type

The shared rules decide. Here, "whoever uses the project" is a visitor of the site, or its owner in admin:

- **The project's code** is `app/`, `bootstrap/`, `config/`, `database/`, `lang/`, `public/`, `resources/`, and `routes/`. A commit that changes it is never a `chore`.
- **Tools that only check the code** (`phpstan.neon`, `rector.php`, `pint.json`, `solo.config.js`) are `chore`.
- **Deploy commands and `deploy/`** are `ci`, unless the mistake reached visitors: A login page that returned `502` is `fix`.
- **Changes taken from the starter kit** are described as this site's own: `fix: keep encoded redirects and falsy db options`.
