import alpineIcon from '@/../images/projects/alpine.svg';
import avenIcon from '@/../images/projects/aven.png';
import avenPreview from '@/../images/projects/aven-preview.jpg';
import defterIcon from '@/../images/projects/defter.svg';
import limonIcon from '@/../images/projects/limon.svg';
import netwendIcon from '@/../images/projects/netwend.png';
import settinyIcon from '@/../images/projects/settiny.svg';
import verimIcon from '@/../images/projects/verim.svg';
import zipureIcon from '@/../images/projects/zipure.png';

/*
 * Products the owner runs, shown first on /projects and on the home page: websites that are
 * up, and apps to download. The copy (summary, tags) lives in i18n/messages under
 * `projects.items`, per language, by the same key. The GitHub repositories below them come
 * from the server (App\Support\GitHubRepositories).
 */

export type FeaturedProjectKey = 'settiny' | 'defter' | 'alpine' | 'verim' | 'zipure' | 'netwend' | 'limon' | 'aven';

export type FeaturedProject = {
  key: FeaturedProjectKey;
  name: string;
  /**
   * "website" (the default): a site that is up. "app": an app to download, its page on GitHub.
   * "theme": a theme for someone else's software, its page in that software's directory, or
   * on GitHub when it is made for more than one.
   * "package": a package other projects install, its page on GitHub.
   */
  kind?: 'website' | 'app' | 'theme' | 'package';
  /**
   * "live" (the default), or "soon" for one that is not out yet. A site that is "soon" is
   * not linked: there is nothing at its address yet.
   */
  status?: 'live' | 'soon';
  /** The site, for an app or a package its repository, for a theme its page in the directory. */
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
  /**
   * A picture of the product at work (2:1, 1200 px wide), shown on /projects beside its
   * summary. Its description for screen readers is `imageAlt` in the product's copy.
   */
  image?: string;
  /** What an app runs on, as the platform names it ("macOS 15+"). */
  platform?: string;
  /**
   * Where an app is downloaded from. Until `ready`, the button is shown but cannot be
   * pressed. A GitHub release fits: ".../releases/latest/download/<file>" always points
   * at the newest release's file of that name, so the link never has to change.
   */
  download?: { url: string; ready: boolean };
  /** A theme's page in the Visual Studio Code Marketplace, where it is installed from. */
  marketplace?: string;
  /** The site's own terminal wears it, so it can be tried there ("Try Aven"). */
  inTerminal?: boolean;
  /**
   * A live scene on its panel (components/site/projects): Netwend's fiber-optic cable (FiberCable), or
   * Limon checking a commit in a terminal (LimonCheck).
   */
  scene?: 'fiber-cable' | 'limon-check';
  /**
   * Paid editions, each with its checkout page (a Polar checkout link, as the product's own
   * landing page has them), shown on /projects as "Buy <name>" buttons.
   */
  editions?: readonly { name: string; url: string }[];
  /** Games it covers, as their own names (not translated). */
  games?: readonly string[];
  /** The version now live, shown beside the address. */
  version?: string;
  /**
   * The same product made for other software, each with its own page: a theme kept for a
   * second forum, say. Shown beside the main one, "soon" until it is out.
   */
  siblings?: readonly { platform: string; url: string; status?: 'live' | 'soon' }[];
  /** A path on the site worth a second button ("Browse players"). */
  browsePath?: string;
  /**
   * Whether the site serves its pages in the visitor's language: `rootLocale` at its root,
   * the other languages under their code ("/tr", "/en").
   */
  localized?: boolean;
  /** The language a localized site serves at its root; English when not given. */
  rootLocale?: string;
};

/** A page of the project, in the visitor's language when the project has it. */
export function projectUrl(project: FeaturedProject, locale: string, path = '') {
  const prefix = project.localized && locale !== (project.rootLocale ?? 'en') ? `/${locale}` : '';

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
    key: 'defter',
    name: 'Defter',
    url: 'https://usedefter.com',
    host: 'usedefter.com',
    icon: defterIcon,
    localized: true,
    rootLocale: 'tr',
  },
  {
    key: 'alpine',
    name: 'Alpine',
    kind: 'theme',
    url: 'https://community.mybb.com/mods.php?action=view&pid=1767',
    host: 'community.mybb.com',
    icon: alpineIcon,
    version: '3.0',
    platform: 'MyBB, Flarum',
    // Pro and Pro Max are the MyBB theme's; Flarum's Pro has no checkout yet.
    editions: [
      { name: 'Pro', url: 'https://buy.polar.sh/polar_cl_a4SzpRKO4PomLhXscTYZEKIzSYwEGXL1bUYXR3qmNik' },
      { name: 'Pro Max', url: 'https://buy.polar.sh/polar_cl_UibZ1T1KA6r3xSaYGVFu0gDdXhMqPlfIGfU8v0qUfH3' },
    ],
    siblings: [{ platform: 'Flarum 2', url: 'https://github.com/tedem/flarum-alpine' }],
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
    key: 'zipure',
    name: 'Zipure',
    kind: 'app',
    status: 'soon',
    url: 'https://github.com/tedem/Zipure-macOS',
    host: 'github.com/tedem/Zipure-macOS',
    icon: zipureIcon,
    platform: 'macOS 15+',
    // Its file carries the version (Zipure-1.0.dmg), so the button opens the newest release.
    download: {
      url: 'https://github.com/tedem/Zipure-macOS/releases/latest',
      ready: false,
    },
  },
  {
    key: 'netwend',
    name: 'Netwend',
    kind: 'app',
    url: 'https://github.com/tedem/netwend',
    host: 'github.com/tedem/netwend',
    icon: netwendIcon,
    scene: 'fiber-cable',
    platform: 'macOS, Windows',
    // Its files carry the version (Netwend_0.1.0_universal.dmg), so the button opens the
    // newest release, where the visitor picks the file for their system.
    download: {
      url: 'https://github.com/tedem/netwend/releases/latest',
      ready: true,
    },
  },
  {
    key: 'limon',
    name: 'Limon',
    kind: 'package',
    url: 'https://github.com/tedem/limon',
    host: 'github.com/tedem/limon',
    scene: 'limon-check',
    icon: limonIcon,
    platform: 'Node.js',
  },
  {
    key: 'aven',
    name: 'Aven',
    kind: 'theme',
    url: 'https://github.com/tedem/aven',
    host: 'github.com/tedem/aven',
    icon: avenIcon,
    image: avenPreview,
    platform: 'Apple Terminal, VS Code',
    marketplace: 'https://marketplace.visualstudio.com/items?itemName=tedem.aven',
    inTerminal: true,
  },
];
