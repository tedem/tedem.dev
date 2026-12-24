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

  // On the public site buttons are capsules and the outlined ones glass, as Liquid Glass
  // draws them (app.css); the admin keeps its own. The tab bar, terminal, and cookie notice
  // sit inside too, so their buttons match.
  return (
    // .site-root gives the public site its canvas, surfaces, and rounder corners (app.css).
    <div className="site-root [&_[data-slot=button][data-variant=outline]]:glass [&_[data-slot=button]]:rounded-full">
      {/* One column on the canvas; cards and glass give the page its depth, not rules. */}
      <div className="lg:px-10">
        <div className="mx-auto flex min-h-lvh w-full max-w-7xl flex-col max-md:pb-[calc(88px+env(safe-area-inset-bottom))]">
          {/* Top of the page */}
          <div className="sr-only" id="top">
            {t.layout.topOfPage}
          </div>

          {/* Skip link */}
          <a className="sr-only focus:not-sr-only focus:relative focus:z-40" href="#main-content">
            {t.layout.skipToContent}
          </a>

          <Header />

          <main id="main-content" className="flex-1">
            {children}
          </main>

          <Footer />
        </div>
      </div>

      {/* What passes under the bars softens before it's covered (app.css). */}
      <div aria-hidden="true" className="scroll-edge scroll-edge-top" />
      <div aria-hidden="true" className="scroll-edge scroll-edge-bottom md:hidden" />

      <TabBar />
      <Terminal />
      <CookieConsent />
    </div>
  );
}
