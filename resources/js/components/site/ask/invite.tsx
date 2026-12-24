import { LooseNotes } from '@/components/site/ask/jar';
import { cell } from '@/components/site/cells';
import { Button } from '@/ui/button';
import { useMessages, useRoutes } from '@/i18n';
import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';

/** The way to /ask from the pages about contact, for those who have a question and no project. */
export function AskInvite() {
  const copy = useMessages().ask.invite;
  const routes = useRoutes();

  return (
    <section
      aria-labelledby="ask-invite-title"
      className={cn(
        cell,
        'group/invite relative isolate flex flex-col gap-6 overflow-hidden md:flex-row md:items-center',
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 -z-10 size-72 rounded-full bg-violet-500 opacity-[0.1] blur-3xl dark:opacity-[0.16]"
      />
      <LooseNotes className="w-32 shrink-0 transition-[rotate] duration-500 motion-safe:group-hover/invite:-rotate-6" />
      <div className="min-w-0 flex-1">
        <h3 id="ask-invite-title" className="text-2xl/8 font-medium tracking-[-0.03em]">
          {copy.title}
        </h3>
        <p className="text-muted-foreground mt-3 text-base/7 text-pretty">{copy.text}</p>
      </div>
      <Button size="lg" variant="outline" className="self-start md:self-center" asChild>
        <Link href={routes.ask().url} prefetch>
          {copy.action}
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Link>
      </Button>
    </section>
  );
}
