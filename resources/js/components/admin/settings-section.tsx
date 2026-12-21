import { useId, type ReactNode } from 'react';

/**
 * One block of a settings page, on a card of its own: the title and a line about it in a
 * left column, the form on the right. Stacks below lg.
 */
export default function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const id = useId();

  return (
    <section aria-labelledby={id} className="card grid gap-6 p-6 md:p-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
      <header className="space-y-1">
        <h2 id={id} className="text-base font-medium tracking-[-0.015em]">
          {title}
        </h2>
        <p className="text-muted-foreground text-sm/6 text-pretty">{description}</p>
      </header>

      <div className="max-w-xl min-w-0 space-y-6">{children}</div>
    </section>
  );
}
