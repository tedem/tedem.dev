# tedem.dev

![tedem.dev: the code behind my website. Turkish and English pages, a Markdown blog, my products, and an admin area, built with Laravel 13, Inertia 3, React 19, and Tailwind CSS 4](.github/assets/social-preview.png)

The personal website of [tedem](https://tedem.dev/), built with [Laravel](https://laravel.com/).

[![PHP](https://img.shields.io/badge/PHP-8.5+-777bb4?logo=php)](https://www.php.net/)
[![Laravel](https://img.shields.io/badge/Laravel-13.x-ff2d20?logo=laravel)](https://laravel.com/)
[![Inertia.js](https://img.shields.io/badge/Inertia.js-3.x-155dfc?logo=inertia)](https://inertiajs.com/)
[![React Starter Kit](https://img.shields.io/badge/React_Starter_Kit-528c23b-61dafb?logo=react)](https://github.com/laravel/react-starter-kit)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.x-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Radix UI](https://img.shields.io/badge/Radix_UI-1.x-161618?logo=radixui)](https://www.radix-ui.com/)
[![License](https://img.shields.io/badge/License-MIT-155dfc)](LICENSE)

## Features

- **Two languages:** Turkish at `/` and English under `/en`, with translated pages, `hreflang` links, a bilingual sitemap, and error pages in the visitor's language. The copy lives in `resources/js/i18n/messages`.
- **Blog:** Posts are written in Markdown in the admin area (`/admin`), each in one language, with code highlighting ([Phiki](https://github.com/phikiphp/phiki)) and short, permanent URLs (`/posts/{slug}/{id}`).
- **Comments:** Readers comment on posts without an account, and a comment is published once it's approved in the admin area.
- **Projects:** the products I run and my public GitHub repositories at `/projects`, fetched and cached on the server (setup and the optional token: [deploy/README.md](deploy/README.md#github-repositories))
- **Workshop:** how far each product has come, a journal of short notes, and an email to those who ask for one when a product is out, at `/workshop`
- **Questions:** Anyone can ask one at `/ask`, without a name if they like. The answer is published there or, if they prefer, goes only to their inbox.
- **Contact:** a form at `/contact` that arrives as an email, and a WhatsApp button when a number is set
- **SEO:** canonical URLs, Open Graph and Twitter cards, JSON-LD structured data, `sitemap.xml`, `robots.txt`, and `noindex` on everything that isn't a public page
- **Server-side rendering** with Inertia, so pages arrive as full HTML

## Requirements

- PHP 8.5+ and Composer
- Node.js 24.11+ (or 22.22.1+)
- SQLite for local development (the default in `.env.example`)

## Getting started

```bash
composer setup   # install dependencies, create .env, migrate, install Git hooks, build assets
composer dev     # run the app, queue, logs, and Vite together
```

The site is at the URL in `APP_URL`. Sign-up is closed by default; to write posts, create an admin account from the command line, then sign in at `/admin/login`:

```bash
php artisan admin:create
```

Set `REGISTRATION_ENABLED=true` in `.env` to open sign-up at `/admin/register`; `php artisan admin:grant you@example.com` then makes a registered account an admin.

## Checks

| Command                 | What it does                           |
| ----------------------- | -------------------------------------- |
| `composer test`         | Pint, PHPStan, and the Pest test suite |
| `composer test:pgsql`   | The tests on PostgreSQL, see below     |
| `composer types:check`  | PHPStan (level 8)                      |
| `composer rector:check` | Rector, without changing files         |
| `npm run check`         | Vite+ lint and formatting              |
| `npm run types:check`   | TypeScript                             |

Git hooks, run by [Solo](https://github.com/tedem/solo) and set in `solo.config.js`, run them for you: formatting and Rector on commit, commit message rules, then static analysis, tests, and a build before every push.

The tests use SQLite in memory, and the server has PostgreSQL 17. Before a change to the database or its queries goes out, run them on PostgreSQL too. They empty the database `tedem_test`, which has to be there (`createdb tedem_test`); `DB_HOST`, `DB_PORT`, `DB_USERNAME`, and `DB_PASSWORD` come from the command line or `.env`:

```bash
DB_USERNAME=$(whoami) composer test:pgsql
```

## Contributing

Commit messages follow the rules in [CONTRIBUTING.md](CONTRIBUTING.md), checked by Solo.

## Deployment

The site runs on a Debian server with nginx, PHP-FPM, and PostgreSQL. [deploy/README.md](deploy/README.md) covers the server setup; after pushing to `main`, run this on the server:

```bash
php artisan deploy:update
```

## UI components

The buttons, dialogs, menus, tabs, and the rest live in `resources/js/ui`, one file per component. They are the site's own, built on [Radix UI](https://www.radix-ui.com/) primitives for keyboard and screen reader behavior and styled with Tailwind. A component's looks come from `variants()` in `resources/js/ui/variants.ts`, and `cn()` in `resources/js/lib/utils.ts` merges a caller's classes over its own.

## License

The code is open source under the [MIT License](LICENSE). It doesn't cover:

- the site's texts and posts, the _tedem_ name and logo, and the names, icons, and pictures of my products, which stay mine
- the demos of my products in `public/showcase`, which come under each product's own license; the fonts in them keep theirs, in the file beside them
- the names and logos of others, which belong to their owners
