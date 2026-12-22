import type { InertiaLinkProps } from '@inertiajs/react';
import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/** Knows the site's own spacing step and text size (`--spacing-gutter`, `--text-lead` in app.css). */
const twMerge = extendTailwindMerge({ extend: { theme: { spacing: ['gutter'], text: ['lead'] } } });

/** Joins class names and lets a later Tailwind class win over an earlier one for the same property. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function toUrl(url: NonNullable<InertiaLinkProps['href']>): string {
  return typeof url === 'string' ? url : url.url;
}
