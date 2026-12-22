import type { ReactNode } from 'react';

/**
 * The frame of every admin page, so they all start the same way: the title, a line under
 * it and the page's actions, then the content, on cards, with the same padding everywhere.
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
      <header className="relative isolate px-4 pt-10 pb-8 md:px-6 lg:px-8 lg:pt-14 lg:pb-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 space-y-2">
            {/* Takes focus when what had it is gone, after a deletion. */}
            <Title
              tabIndex={-1}
              className="text-[1.75rem]/[1.15] font-medium tracking-[-0.03em] text-balance outline-none"
            >
              {title}
            </Title>
            {description && (
              <p className="text-muted-foreground max-w-2xl text-[0.9375rem]/6 text-pretty">{description}</p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-10 px-4 pb-10 md:px-6 lg:px-8">{children}</div>
    </>
  );
}
