import { Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import BrandMark from '@/components/shared/brand-mark';
import { WORDMARK } from '@/content/profile';
import { useConnectionErrors } from '@/hooks/use-connection-errors';
import { useDocumentLanguage } from '@/hooks/use-document-language';
import { useFocusRefusedField } from '@/hooks/use-focus-refused-field';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
  const [offline, setOffline] = useState(false);
  useConnectionErrors(() => setOffline(true));
  useFocusRefusedField();
  useDocumentLanguage('en');
  useEffect(
    () =>
      router.on('start', ({ detail }) => {
        if (!detail.visit.prefetch) setOffline(false);
      }),
    [],
  );

  return (
    <main className="admin-root bg-background [&_[data-slot=button][data-variant=outline]]:glass relative isolate flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10 [&_[data-slot=button]]:rounded-full">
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
          {offline && (
            <p role="alert" className="text-destructive text-center text-sm font-medium">
              The site can't be reached. Check your connection and try again.
            </p>
          )}
          {children}
        </div>
      </div>
    </main>
  );
}
