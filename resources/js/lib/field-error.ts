import { cn } from '@/lib/utils';

/**
 * Ties a field to the InputError with the same `field`, so a screen reader says that the field was
 * refused and why. `hint` is the id of a text that always describes it.
 */
export function fieldError(id: string, message: string | undefined, hint?: string) {
  return {
    'aria-invalid': message ? true : undefined,
    'aria-describedby': cn(hint, message && `${id}-error`) || undefined,
  };
}
