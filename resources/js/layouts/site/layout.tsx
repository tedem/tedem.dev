import CookieConsent from '@/components/site/cookie-consent';
import { Terminal } from '@/components/site/terminal';
import Header, { TabBar } from '@/layouts/site/header';
import Footer from '@/layouts/site/footer';
import { useLocale, useMessages } from '@/i18n';
import { useLiveFavicon } from '@/hooks/use-live-favicon';
import { useOwnerTime } from '@/hooks/use-owner-time';
import { useEffect } from 'react';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const locale = useLocale();
  const t = useMessages();
  const { phase } = useOwnerTime();

  // A green square on the tab's icon while the owner is at the desk.
  useLiveFavicon(phase);

  // The server sets <html lang> on the first load; client visits between languages update it here.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <>
      {/* The page sits in one framed column with hairline sides, as on laravel.com/cloud;
          the margin outside it stays empty. */}
      <div className="lg:px-16">
        <div className="border-border mx-auto flex min-h-lvh w-full max-w-7xl flex-col max-md:pb-[calc(4rem+env(safe-area-inset-bottom))] lg:border-x">
          {/* Top of the page */}
          <div className="sr-only" id="top">
            {t.layout.topOfPage}
          </div>

          {/* Skip link */}
          <a className="sr-only focus:not-sr-only" href="#main-content">
            {t.layout.skipToContent}
          </a>

          <Header />

          <main id="main-content" className="flex-1">
            {children}
          </main>

          <Footer />
        </div>
      </div>

      <TabBar />
      <Terminal />
      <CookieConsent />
    </>
  );
}
