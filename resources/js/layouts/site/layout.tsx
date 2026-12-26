import ErrorBoundary from '@/components/shared/error-boundary';
import { GUTTER, PAGE_BOTTOM, PAGE_TOP } from '@/components/site/container';
import CookieConsent from '@/components/site/cookie-consent';
import { sectionTitle } from '@/components/site/section-header';
import { PageAnnouncer } from '@/components/site/page-announcer';
import { Notice } from '@/components/site/notice';
import { Terminal } from '@/components/site/terminal';
import Header, { TabBar } from '@/layouts/site/header';
import Footer from '@/layouts/site/footer';
import { useLocale, useMessages } from '@/i18n';
import { useLiveFavicon } from '@/hooks/use-live-favicon';
import { useOwnerTime } from '@/hooks/use-owner-time';
import { whenSettled } from '@/lib/settled';
import { cn } from '@/lib/utils';
import { usePage } from '@inertiajs/react';
import { useEffect, useLayoutEffect } from 'react';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const t = useMessages();
  const { phase } = useOwnerTime();
  const { url } = usePage();

  // A green square on the tab's icon while the owner is at the desk.
  useLiveFavicon(phase);

  // The server sets <html lang> on the first load; client visits between languages update it here.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // A new page starts at its top at once. The smooth scrolling is for links within a page: Here
  // it would glide through the new text from as far down as the last page was.
  useLayoutEffect(() => {
    const { style } = document.documentElement;
    style.scrollBehavior = 'auto';
    const cancel = whenSettled(() => style.removeProperty('scroll-behavior'));

    return () => {
      cancel();
      style.removeProperty('scroll-behavior');
    };
  }, [url]);

  // On the public site buttons are capsules and the outlined ones glass, as Liquid Glass
  // draws them (app.css); the admin keeps its own. The tab bar, terminal, and cookie notice
  // sit inside too, so their buttons match.
  return (
    // .site-root gives the public site its canvas, surfaces, and rounder corners (app.css).
    <div className="site-root [&_[data-slot=button][data-variant=outline]]:glass [&_[data-slot=button]]:rounded-full">
      {/* One column on the canvas; cards and glass give the page its depth, not rules. */}
      <div className="lg:px-10">
        <div className="low:max-md:pb-6 mx-auto flex min-h-lvh w-full max-w-7xl flex-col max-md:pb-[calc(88px+env(safe-area-inset-bottom))]">
          {/* Top of the page */}
          <div className="sr-only" id="top">
            {t.layout.topOfPage}
          </div>

          {/* Skip link */}
          <a className="sr-only focus:not-sr-only focus:relative focus:z-40" href="#main-content">
            {t.layout.skipToContent}
          </a>

          <Header />

          <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
            <ErrorBoundary
              resetKey={url}
              fallback={
                <div className={cn(GUTTER, PAGE_TOP, PAGE_BOTTOM)}>
                  <h1 className={sectionTitle}>{t.errors[500].title}</h1>
                  <p className="text-muted-foreground text-lead mt-4 max-w-md text-pretty">{t.errors[500].message}</p>
                </div>
              }
            >
              {children}
            </ErrorBoundary>
          </main>

          <Footer />
        </div>
      </div>

      {/* What passes under the bars softens before it's covered (app.css). */}
      <div aria-hidden="true" className="scroll-edge scroll-edge-top low:hidden" />
      <div aria-hidden="true" className="scroll-edge scroll-edge-bottom low:hidden md:hidden" />

      <TabBar />
      <Terminal />
      <CookieConsent />
      <Notice />
      <PageAnnouncer />
    </div>
  );
}
