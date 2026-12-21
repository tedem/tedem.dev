/** A public GitHub repository of the owner's, as App\Support\GitHubRepositories sends it. */
export type GitHubRepository = {
  name: string;
  description: string | null;
  url: string;
  /** The website set on the repository, if any. */
  homepage: string | null;
  language: string | null;
  stars: number;
  /** Calendar day of the last push, "YYYY-MM-DD". */
  pushedAt: string | null;
  /** Its social preview image, served from this site; null when none was uploaded on GitHub. */
  image: string | null;
};

/**
 * The GitHub contribution calendar for the last year (App\Support\GitHubContributions):
 * consecutive days from `start`, each with its count and a level from 0 (none) to 4.
 */
export type GitHubContributions = {
  total: number;
  /** The first day, "YYYY-MM-DD"; GitHub starts the calendar on a Sunday. */
  start: string;
  counts: number[];
  levels: number[];
};
