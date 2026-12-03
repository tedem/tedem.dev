import { DotField } from '@/components/site/ornaments';
import type { ReactNode } from 'react';

/**
 * The frame of every admin page, so they all start the same way: a header band with the
 * title, a line under it and the page's actions, over the site's dot field, then the
 * content with the same padding everywhere.
 */
export default function AdminPage({
  title,
  description,
  actions,
  as: Title = 'h1',
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  /** The title's element; h2 where the page below has its own h1 (settings). */
  as?: 'h1' | 'h2';
  children: ReactNode;
}) {
  return (
    <>
      <header className="border-border relative isolate border-b px-6 py-10 lg:px-8 lg:py-12">
        <DotField className="inset-y-0 right-0 -z-10 hidden w-1/2 lg:block" />

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <Title className="text-[1.75rem]/[1.15] font-medium tracking-[-0.03em] text-balance">{title}</Title>
            {description && (
              <p className="text-muted-foreground max-w-2xl text-[0.9375rem]/6 text-pretty">{description}</p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-10 p-6 lg:p-8">{children}</div>
    </>
  );
}
