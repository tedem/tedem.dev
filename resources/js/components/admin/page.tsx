import type { ReactNode } from 'react';

/**
 * The frame of every admin page, so they all start the same way: the title, a line under
 * it, and the page's actions, then the content, on cards, with the same padding everywhere.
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
      <header className="relative isolate px-4 pt-10 pb-8 md:px-6 md:pt-12 md:pb-10 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex min-w-0 flex-col gap-4">
            {/* Takes focus when what had it is gone, after a deletion. */}
            <Title
              tabIndex={-1}
              className="text-[2rem]/[1.15] font-medium tracking-[-0.03em] text-balance outline-none"
            >
              {title}
            </Title>
            {description && <p className="text-muted-foreground max-w-2xl text-base/6 text-pretty">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-10 px-4 pb-10 md:px-6 lg:px-8">{children}</div>
    </>
  );
}
