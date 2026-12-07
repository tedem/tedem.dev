import settinyIcon from '@/../images/projects/settiny.svg';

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
  /**
   * The project's own icon, shown beside its name: from the site's favicon.svg, its viewBox
   * widened to the macOS icon grid (the tile 80% of the square, centred). Kept in
   * resources/images/projects; imported, so Vite fingerprints it.
   */
  icon?: string;
  /** Games it covers, as their own names (not translated). */
  games?: readonly string[];
  /** The version now live, shown beside the address. */
  version?: string;
  /** A path on the site worth a second button ("Browse players"). */
  browsePath?: string;
  /** Whether the site serves English at its root and other languages under their code ("/tr"). */
  localized?: boolean;
};

/** A page of the project, in the visitor's language when the project has it. */
export function projectUrl(project: FeaturedProject, locale: string, path = '') {
  const prefix = project.localized && locale !== 'en' ? `/${locale}` : '';

  return `${project.url}${prefix}${path}`;
}

export const FEATURED_PROJECTS: readonly FeaturedProject[] = [
  {
    key: 'settiny',
    name: 'Settiny',
    url: 'https://settiny.com',
    host: 'settiny.com',
    icon: settinyIcon,
    version: '2.0',
    games: ['Counter-Strike 2', 'VALORANT', 'Fortnite'],
    browsePath: '/players',
    localized: true,
  },
];
