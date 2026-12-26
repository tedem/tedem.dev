import type { FeaturedProjectKey } from '@/content/projects';
import { usePage } from '@inertiajs/react';

/** Whether a project isn't out yet, as the admin's workshop page has it (App\Models\ProjectStage). */
export function useUpcoming(): (project: FeaturedProjectKey) => boolean {
  const { upcoming } = usePage().props;

  return (project) => upcoming.includes(project);
}
