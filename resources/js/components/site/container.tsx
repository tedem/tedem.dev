import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

/**
 * The side padding every block inside the site's frame uses (layouts/site/layout.tsx), so
 * text lines up from the header down to the footer: 24px (`gutter` in app.css), 48px from md, and 32px inside
 * the ruled frame from lg, as on laravel.com/cloud. The frame sets the width.
 */
export const GUTTER = 'px-gutter md:px-12 lg:px-8';

/**
 * The space between the site header and the first thing on a page, the same on every page: 80px,
 * 128px from md.
 */
export const PAGE_TOP = 'pt-20 md:pt-32';

/** The space over a section, between it and the one before: 96px, 128px from lg. */
export const SECTION_TOP = 'pt-24 lg:pt-32';

/** The same space between the last section of a page and the footer. */
export const PAGE_BOTTOM = 'pb-24 lg:pb-32';

/** Two columns from xl: the 213px side menu column of laravel.com/cloud, then the content. */
export const SIDEBAR_GRID = 'xl:grid xl:grid-cols-[213px_minmax(0,1fr)]';

export default function Container({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('w-full', GUTTER, className)} {...props}>
      {children}
    </div>
  );
}
