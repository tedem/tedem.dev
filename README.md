# tedem.dev

![tedem.dev: the code behind my website. Turkish and English pages, a Markdown blog, my products, and an admin area, built with Laravel 13, Inertia 3, React 19, and Tailwind CSS 4](.github/assets/social-preview.png)

The code behind [tedem.dev](https://tedem.dev/), my personal website: a blog, my products, and ways to reach me, in Turkish and English, with an admin area of its own.

[![PHP](https://img.shields.io/badge/PHP-8.5+-777bb4?logo=php)](https://www.php.net/)
[![Laravel](https://img.shields.io/badge/Laravel-13.x-ff2d20?logo=laravel)](https://laravel.com/)
[![Inertia.js](https://img.shields.io/badge/Inertia.js-3.x-155dfc?logo=inertia)](https://inertiajs.com/)
[![React Starter Kit](https://img.shields.io/badge/React_Starter_Kit-528c23b-61dafb?logo=react)](https://github.com/laravel/react-starter-kit)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.x-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Radix UI](https://img.shields.io/badge/Radix_UI-1.x-161618?logo=radixui)](https://www.radix-ui.com/)
[![License](https://img.shields.io/badge/License-MIT-155dfc)](LICENSE)

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Project structure](#project-structure)
- [Development](#development)
- [Deployment](#deployment)
- [Contributing](#contributing)
- [License](#license)

## Features

**For visitors**

- **Blog** (`/posts`): search, code highlighting, share images, an Atom feed for each language, and comments that need no account
- **Projects** (`/projects`): the products I run, next to my public GitHub repositories, which the server fetches and caches
- **Workshop** (`/workshop`): how far each product has come, a journal of short notes, and an email when a product is out, for those who ask for one
- **Questions** (`/ask`): Anyone can ask one, without a name if they like. The answer is published there or, if they prefer, goes only to their inbox.
- **Contact** (`/contact`): a form that arrives as an email, and a WhatsApp button when a number is set

**In admin** (`/admin`)

- **Posts:** a Markdown editor with a toolbar, a preview, and a warning before unsaved text is lost
- **Everything readers send:** comments to approve and answer, and questions to reply to
- **Updates:** short statuses for the home page, and the stages and notes of the workshop
- **Sign-in:** passkeys and two-factor authentication

**On every public page**

- **Two languages:** Turkish at `/` and English under `/en`, error pages included
- **Server-side rendering:** Pages arrive as full HTML.
- **Search engines:** canonical URLs, `hreflang` links, Open Graph and Twitter cards, JSON-LD, `sitemap.xml`, and `robots.txt`
- **Light and dark themes**, keyboard and screen reader support, and less motion for those who ask for it

## Tech stack

| Layer     | What                                                                                                                                                                                      |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Back end  | [Laravel 13](https://laravel.com/) on PHP 8.5 or later, with [Fortify](https://laravel.com/docs/fortify) for sign-in and [Phiki](https://github.com/phikiphp/phiki) for code highlighting |
| Front end | [React 19](https://react.dev/) with the React Compiler, TypeScript, and [Inertia 3](https://inertiajs.com/) with server-side rendering                                                    |
| Styles    | [Tailwind CSS 4](https://tailwindcss.com/) and components of the site's own on [Radix UI](https://www.radix-ui.com/)                                                                      |
| Routes    | [Wayfinder](https://github.com/laravel/wayfinder), which turns Laravel's routes into typed functions for the front end                                                                    |
| Database  | SQLite for local development, PostgreSQL 17 on the server                                                                                                                                 |
| Tooling   | [Vite+](https://viteplus.dev/), [Pest](https://pestphp.com/), PHPStan, Rector, Pint, and [Solo](https://github.com/tedem/solo)                                                            |

## Getting started

### Requirements

- PHP 8.5 or later, with the extensions `intl`, `pdo_sqlite`, and `pdo_pgsql`
- [Composer](https://getcomposer.org/)
- Node.js 22 (22.22.1 or later), 24 (24.11 or later), or 26 and later

Composer asks for `pdo_pgsql` even though local development uses SQLite, since the server needs it.

### Installation

```bash
git clone https://github.com/tedem/tedem.dev.git
cd tedem.dev
composer setup
composer dev
```

- `composer setup` installs the dependencies, creates `.env`, runs the migrations, sets up the Git hooks, and builds the assets.
- `composer dev` runs the app, the queue, the logs, and Vite together. The site is then at <http://localhost:8000>.

### Admin account

Sign-up is closed by default. Create an account from the command line, then sign in at `/admin/login`:

```bash
php artisan admin:create
```

To open sign-up at `/admin/register`, set `REGISTRATION_ENABLED=true` in `.env`. This command then makes a registered account an admin:

```bash
php artisan admin:grant you@example.com
```

## Configuration

The site runs with the values of `.env.example`. These are the ones of its own:

| Variable               | What it does                                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `REGISTRATION_ENABLED` | Opens sign-up at `/admin/register`; `false` by default                                                                 |
| `GITHUB_USERNAME`      | The account whose public repositories the projects page lists                                                          |
| `GITHUB_TOKEN`         | Optional: raises GitHub's rate limit and adds the contribution calendar ([more](deploy/README.md#github-repositories)) |
| `CONTACT_RECIPIENT`    | Where messages of the contact form go; `MAIL_FROM_ADDRESS` when empty                                                  |
| `CONTACT_WHATSAPP`     | The number behind the WhatsApp button, digits only with the country code; no button when empty                         |

Emails are written to the log by default (`MAIL_MAILER=log`). The values for the server are in [deploy/README.md](deploy/README.md).

## Project structure

| Path                         | What is in it                                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `app/`                       | The Laravel app; `app/Support` has what the site does beyond its controllers                    |
| `routes/`                    | `site.php` for the public pages, once per language, and `admin.php` for everything behind login |
| `resources/js/pages`         | The pages, for the site, admin, and sign-in                                                     |
| `resources/js/components`    | What the pages are made of                                                                      |
| `resources/js/ui`            | Buttons, dialogs, menus, and the other base components, one file for each                       |
| `resources/js/i18n/messages` | The site's texts in Turkish and English                                                         |
| `resources/js/content`       | The products and the profile                                                                    |
| `resources/og`               | The scripts that draw icons and share images                                                    |
| `public/showcase`            | Demos of my products, copied from their own repositories                                        |
| `deploy/`                    | The server's configuration and the deploy guide                                                 |
| `docs/layout.md`             | The standard for distances, text sizes, and corners, which a test enforces                      |

The base components use Radix UI for keyboard and screen reader behavior. Their looks come from `variants()` in `resources/js/ui/variants.ts`, and `cn()` in `resources/js/lib/utils.ts` merges a caller's classes over their own.

## Development

### Commands

| Command                 | What it does                                           |
| ----------------------- | ------------------------------------------------------ |
| `composer ci:check`     | Every check below except Rector and PostgreSQL         |
| `composer test`         | Pint, PHPStan, and the Pest test suite                 |
| `composer test:pgsql`   | The tests on PostgreSQL                                |
| `composer types:check`  | PHPStan (level 8)                                      |
| `composer rector:check` | Rector, without changing files                         |
| `composer lint`         | Formats the PHP files with Pint                        |
| `npm run check`         | Lint and formatting with Vite+                         |
| `npm run check:fix`     | The same, and corrects what it can                     |
| `npm run types:check`   | TypeScript                                             |
| `npm run build:ssr`     | Builds the assets and the server-side rendering bundle |
| `npm run images`        | Draws the icons and the fixed share images again       |

### Git hooks

[Solo](https://github.com/tedem/solo) runs the checks by itself, as `solo.config.js` sets them: formatting and Rector on commit, the rules for commit messages, and static analysis, the tests, and a build before every push.

### Tests on PostgreSQL

The tests use SQLite in memory, but the server has PostgreSQL 17. Run them on PostgreSQL too before a change to the database or its queries goes out:

```bash
createdb tedem_test
DB_USERNAME=$(whoami) composer test:pgsql
```

The tests empty the database `tedem_test`. `DB_HOST`, `DB_PORT`, `DB_USERNAME`, and `DB_PASSWORD` come from the command line or `.env`.

## Deployment

The site runs on a Debian server with nginx, PHP-FPM, and PostgreSQL, behind Cloudflare. It goes live from `main`: After a push, run this on the server:

```bash
php artisan deploy:update
```

[deploy/README.md](deploy/README.md) covers the rest, from an empty server to backups and troubleshooting.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) has the setup, the way of working, and the rules for commit messages.

## License

The code is open source under the [MIT License](LICENSE). It doesn't cover:

- the site's texts and posts, the _tedem_ name and logo, and the names, icons, and pictures of my products, which stay mine
- the demos of my products in `public/showcase`, which come under each product's own license; the fonts in them keep theirs, in the file beside them
- the names and logos of others, which belong to their owners
