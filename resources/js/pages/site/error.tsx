import { cell, Cells } from '@/components/site/cells';
import { GUTTER, PAGE_BOTTOM, PAGE_TOP } from '@/components/site/container';
import { HoleGame } from '@/components/site/hole-game';
import { Button } from '@/ui/button';
import { useMessages, useRoutes, useSitePages } from '@/i18n';
import { cn } from '@/lib/utils';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

/*
 * The site's error page, rendered by App\Exceptions\RenderErrorPage for client errors and
 * (outside debug mode) 500 and 503. A client error without a text of its own has a general one.
 * Laid out like the laravel.com 404: the title, what went wrong (with the requested path), two
 * buttons, then the main pages as cells. A 404 has a scene beside the text: the logo and the
 * hole it can fall through (HoleGame).
 */

type Known = 400 | 403 | 404 | 419 | 429 | 500 | 503;

const focusRing = 'outline-none focus-visible:ring-inset focus-visible:ring-2 focus-visible:ring-ring';

/** The path as the address bar shows it: letters readable, spaces and invisible characters still as codes. */
function readable(path: string) {
  try {
    return decodeURI(path).replace(/[\p{Cc}\p{Cf}\p{Z}]/gu, encodeURIComponent);
  } catch {
    return path; // Not valid UTF-8 behind its percent signs.
  }
}

export default function ErrorPage({ status }: { status: number }) {
  const { url } = usePage();
  const path = readable(url.split(/[?#]/)[0]);
  const t = useMessages();
  const routes = useRoutes();
  const home = routes.home().url;
  // The home page has the button above, so the four others fill their rows at every width.
  const pages = useSitePages().filter(({ href }) => href !== home);
  const { title, message } =
    t.errors[status === 405 ? 400 : (status as Known)] ?? (status < 500 ? t.errors.refused : t.errors[500]);

  return (
    <>
      <Head title={`${status} ${title}`} />

      <section
        className={cn(
          'grid min-h-[36rem] content-start items-start gap-x-4 gap-y-10 pb-10 lg:pb-12',
          PAGE_TOP,
          // On the same columns as the four cards below, so the game stands over the last two.
          status === 404 && 'lg:grid-cols-2',
          GUTTER,
        )}
      >
        <div className="flex min-w-0 flex-col gap-6">
          <p className="glass chip text-muted-foreground min-h-8 tabular-nums">{t.errors.label(status)}</p>
          <h1 className="text-[min(2.5rem,11.5vw)]/[1.05] font-medium tracking-[-0.05em] text-pretty sm:text-[3.5rem]/[1.02]">
            {title}
          </h1>
          <div className="text-lead flex max-w-[37.25rem] flex-col gap-3 tracking-[-0.01em]">
            {status === 404 && (
              <code className="bg-muted line-clamp-2 w-fit rounded-sm px-1.5 py-0.5 font-mono text-sm break-all">
                {path}
              </code>
            )}
            <p className="text-muted-foreground text-pretty">{message}</p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-2">
            <Button size="lg" className="max-sm:h-12" asChild>
              <Link href={home}>
                <ArrowLeft data-icon="inline-start" aria-hidden="true" />
                {t.common.backHome}
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="max-sm:h-12" asChild>
              <Link href={routes.contact().url}>
                {t.errors.reportProblem}
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        {status === 404 && (
          <HoleGame
            href={home}
            label={t.errors.gameLabel}
            hint={t.errors.game}
            className="sm:min-h-[280px] lg:min-h-[420px]"
          />
        )}
      </section>

      <nav aria-labelledby="error-nav-title" className={PAGE_BOTTOM}>
        <h2 id="error-nav-title" className="sr-only">
          {t.errors.tryThese}
        </h2>
        <Cells columns={pages.length} from="lg" as="ul" className="sm:grid-cols-2">
          {pages.map(({ label, href }, index) => (
            <li key={href} className="flex">
              <Link
                href={href}
                className={cn(
                  cell,
                  'group hover:bg-card active:bg-muted flex flex-1 flex-col gap-8 transition-[background-color,translate] motion-safe:hover:-translate-y-0.5',
                  focusRing,
                )}
              >
                <span className="text-muted-foreground text-xs font-medium tabular-nums" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="flex items-center justify-between gap-3 text-lg/[1.3] font-medium tracking-[-0.02em]">
                  {label}
                  <ArrowRight
                    className="text-subtle group-hover:text-foreground size-5 shrink-0 transition-transform motion-safe:group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          ))}
        </Cells>
      </nav>
    </>
  );
}
