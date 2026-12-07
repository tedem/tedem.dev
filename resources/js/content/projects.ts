import settinyIcon from '@/../images/projects/settiny.svg';
import verimIcon from '@/../images/projects/verim.svg';
import zipCleanerIcon from '@/../images/projects/zip-cleaner.png';

/*
 * Products the owner runs, shown first on /projects and on the home page: websites that are
 * up, and apps to download. The copy (summary, tags) lives in i18n/messages under
 * `projects.items`, per language, by the same key. The GitHub repositories below them come
 * from the server (App\Support\GitHubRepositories).
 */

export type FeaturedProjectKey = 'settiny' | 'verim' | 'zipCleaner';

export type FeaturedProject = {
  key: FeaturedProjectKey;
  name: string;
  /** "website" (the default): a site that is up. "app": an app to download, its page on GitHub. */
  kind?: 'website' | 'app';
  /**
   * "live" (the default), or "soon" for one that is not out yet. A site that is "soon" is
   * not linked: there is nothing at its address yet.
   */
  status?: 'live' | 'soon';
  /** The site, or for an app its repository. */
  url: string;
  /** The address as shown on the page. */
  host: string;
  /**
   * The project's own icon, shown beside its name: an app's from its asset catalog (AppIcon,
   * 256 px), a site's from its favicon.svg, its viewBox widened to the same macOS grid (the
   * tile 80% of the square, centred) so both sit alike. Kept in resources/images/projects;
   * imported, so Vite fingerprints it.
   */
  icon?: string;
  /** What an app runs on, as the platform names it ("macOS 15+"). */
  platform?: string;
  /**
   * Where an app is downloaded from. Until `ready`, the button is shown but cannot be
   * pressed. A GitHub release fits: ".../releases/latest/download/<file>" always points
   * at the newest release's file of that name, so the link never has to change.
   */
  download?: { url: string; ready: boolean };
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
  {
    key: 'verim',
    name: 'Verim',
    status: 'soon',
    url: 'https://verim.app',
    host: 'verim.app',
    icon: verimIcon,
  },
  {
    key: 'zipCleaner',
    name: 'Zip Cleaner',
    kind: 'app',
    status: 'soon',
    url: 'https://github.com/tedem/ZipCleaner',
    host: 'github.com/tedem/ZipCleaner',
    icon: zipCleanerIcon,
    platform: 'macOS 15+',
    download: {
      url: 'https://github.com/tedem/ZipCleaner/releases/latest/download/ZipCleaner.dmg',
      ready: false,
    },
  },
];
