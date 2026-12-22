import { Link } from '@inertiajs/react';
import BrandMark from '@/components/shared/brand-mark';
import { WORDMARK } from '@/content/profile';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
  return (
    <div className="admin-root bg-background [&_[data-slot=button][data-variant=outline]]:glass relative isolate flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10 [&_[data-slot=button]]:rounded-full">
      <div className="card p-gutter w-full max-w-sm md:p-8">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-8">
            <Link href={home()}>
              <BrandMark className="size-8 text-sm" />
              <span className="sr-only">{WORDMARK}</span>
            </Link>

            <div className="flex flex-col gap-2 text-center">
              <h1 className="text-xl/[1.35] font-medium tracking-[-0.02em]">{title}</h1>
              <p className="text-muted-foreground text-center text-sm">{description}</p>
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
