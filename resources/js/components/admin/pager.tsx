import { Button } from '@/components/ui/button';
import type { AdminPagination } from '@/types';
import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Under a paginated admin list: where the list stands ("51–100 of 340"), then previous and
 * next. Shown only when there is more than one page, so a short list never looks cut off
 * and a long one always says so.
 */
export default function Pager({ pagination, label }: { pagination: AdminPagination; label: string }) {
  const { from, to, total, previous, next, lastPage } = pagination;

  if (lastPage <= 1) return null;

  return (
    <nav aria-label={label} className="mt-6 flex flex-wrap items-center justify-between gap-4">
      <p className="text-muted-foreground text-sm tabular-nums">
        {from}–{to} of {total}
      </p>
      <div className="flex gap-2">
        {previous ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={previous} rel="prev">
              <ChevronLeft data-icon="inline-start" aria-hidden="true" />
              Previous
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            <ChevronLeft data-icon="inline-start" aria-hidden="true" />
            Previous
          </Button>
        )}
        {next ? (
          <Button variant="outline" size="sm" asChild>
            <Link href={next} rel="next">
              Next
              <ChevronRight data-icon="inline-end" aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>
            Next
            <ChevronRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        )}
      </div>
    </nav>
  );
}
