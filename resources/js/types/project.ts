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
};
