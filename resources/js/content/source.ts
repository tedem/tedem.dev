/*
 * What the footer says about how this site is made (layouts/site/footer.tsx): its public
 * repository, what it is built with, and a few parts of Laravel it leans on, each with the
 * file that shows it. What each does here is in i18n/messages (footer.source.about), by the
 * same key. tests/Feature/Site/SourceTest.php checks the files and the versions.
 */

export const REPOSITORY = 'https://github.com/tedem/tedem.dev';

export const STACK = ['Laravel 13', 'Inertia 3', 'React 19', 'Tailwind CSS 4'] as const;

export const LARAVEL_PARTS = [
  { key: 'flexible', name: 'Cache::flexible', file: 'app/Support/GitHubRepositories.php' },
  { key: 'pool', name: 'Http::pool', file: 'app/Support/GitHubSocialImages.php' },
  { key: 'queue', name: 'ShouldQueue', file: 'app/Mail/ContactMessage.php' },
  { key: 'limiter', name: 'RateLimiter', file: 'app/Providers/FortifyServiceProvider.php' },
  { key: 'scope', name: '#[Scope]', file: 'app/Models/Post.php' },
  { key: 'fortify', name: 'Fortify', file: 'config/fortify.php' },
  { key: 'wayfinder', name: 'Wayfinder', file: 'vite.config.ts' },
  { key: 'pest', name: 'Pest', file: 'tests/Pest.php' },
] as const;

/** A file of the site on GitHub, as it is on `main`. */
export const sourceUrl = (file: string) => `${REPOSITORY}/blob/main/${file}`;
