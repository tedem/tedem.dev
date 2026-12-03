import { Link } from '@inertiajs/react';
import BrandMark from '@/components/shared/brand-mark';
import { DotField } from '@/components/site/ornaments';
import { WORDMARK } from '@/content/profile';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
  return (
    <div className="bg-background relative isolate flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      {/* The dot field of the site's page headers, fading in from the top right. */}
      <DotField className="inset-0 -z-10" />
      <div className="border-border bg-card w-full max-w-sm border p-8">
        <div className="flex flex-col gap-8">
          <div className="flex flex-col items-center gap-4">
            <Link href={home()} className="mb-1">
              <BrandMark className="size-8 text-sm" />
              <span className="sr-only">{WORDMARK}</span>
            </Link>

            <div className="space-y-2 text-center">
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
