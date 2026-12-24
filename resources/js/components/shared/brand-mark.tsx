import { cn } from '@/lib/utils';

/**
 * The "//." square of the logo, shared by the site header, the admin sidebar, and the
 * auth pages so the brand looks the same everywhere. Its corners are round in proportion
 * to its size, like an app icon's, and the favicon's (resources/og/icons.mjs) are the same;
 * only the site header draws it as a circle. Decorative: The link around it
 * carries the name (WORDMARK in content/profile.ts). Size it with `className`.
 */
export default function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'bg-accent-foreground text-accent flex shrink-0 items-center justify-center rounded-[calc(100%*0.28)] text-sm select-none',
        className,
      )}
    >
      {/* The dot is its own element, so the header's mark can make it look around. */}
      //
      <span data-brand-dot className="inline-block transition-[transform,opacity] duration-300 ease-out">
        .
      </span>
    </span>
  );
}
