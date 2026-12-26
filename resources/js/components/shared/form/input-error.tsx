import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

/** Why a field was refused. `field` is its id; the field itself takes `fieldError()`. */
export default function InputError({
  message,
  field,
  className = '',
  ...props
}: HTMLAttributes<HTMLParagraphElement> & { message?: string; field?: string }) {
  return message ? (
    <p id={field && `${field}-error`} {...props} className={cn('text-sm text-red-600 dark:text-red-400', className)}>
      {message}
    </p>
  ) : null;
}
