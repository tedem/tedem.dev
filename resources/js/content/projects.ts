/*
 * Products the owner runs, shown first on /projects and on the home page. The copy (summary,
 * tags) lives in i18n/messages under `projects.items`, per language, by the same key. The
 * GitHub repositories below them come from the server (App\Support\GitHubRepositories).
 */

export type FeaturedProjectKey = 'settiny';

export type FeaturedProject = {
  key: FeaturedProjectKey;
  name: string;
  url: string;
  /** The address as shown on the page. */
  host: string;
  /** Games it covers, as their own names (not translated). */
  games?: readonly string[];
  /** A page on the site worth a second button ("Browse players"). */
  browseUrl?: string;
};

export const FEATURED_PROJECTS: readonly FeaturedProject[] = [
  {
    key: 'settiny',
    name: 'Settiny',
    url: 'https://settiny.com',
    host: 'settiny.com',
    games: ['Counter-Strike 2', 'Project CW'],
    browseUrl: 'https://settiny.com/players',
  },
];
