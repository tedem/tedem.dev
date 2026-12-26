import type { FeaturedProjectKey } from '@/content/projects';

/** The stops of the road on /workshop, in order (App\Enums\Stage). */
export type Stage = 'idea' | 'design' | 'build' | 'polish' | 'live';

/** A line of the workshop's journal (App\Models\WorkshopNote::toPublic()). */
export type WorkshopNote = {
  id: number;
  /** Null: about this site. */
  project: FeaturedProjectKey | null;
  body: string;
  /** "2026-12-24" */
  date: string;
};

/** A project on the admin's workshop page, with those who wait for it. */
export type AdminWorkshopProject = {
  key: FeaturedProjectKey;
  name: string;
  stage: Stage;
  /** `failedAt`: when its email last couldn't be sent. */
  subscribers: { id: number; email: string; failedAt: string | null }[];
};

/** A journal line in the admin, in both languages. */
export type AdminWorkshopNote = {
  id: number;
  /** The project's name; null when it's about this site. */
  project: string | null;
  bodyTr: string;
  bodyEn: string;
  date: string;
};
