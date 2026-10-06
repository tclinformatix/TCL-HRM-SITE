import { Suspense } from 'react';
import logoDark from '@/assets/images/logo-dark.png';
import AppProvidersWrapper from '@/components/wrappers/AppProvidersWrapper';
import { Figtree } from 'next/font/google';
import Image from 'next/image';
import Script from 'next/script';
import NextTopLoader from 'nextjs-toploader';
import '@/assets/scss/app.scss';
import { DEFAULT_PAGE_TITLE } from '@/context/constants';
import DynamicFaviconLoader from '@/components/utils/DynamicFaviconLoader';
import SessionChecker from '@/components/guards/SessionChecker';
import GlobalNavigationLoader from '@/components/utils/GlobalNavigationLoader';

const figtree = Figtree({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  display: 'swap'
});

export const metadata = {
  title: {
    template: 'NEXORA | %s',
    default: DEFAULT_PAGE_TITLE
  },
  description: 'A Fully Responsive HRM Dashboard.',
  icons: {
    icon: [
      { url: '/favicon.ico' },
    ],
  },
};

const splashScreenStyles = `
#splash-screen {
  position: fixed;
  top: 50%;
  left: 50%;
  background: white;
  display: flex;
  height: 100%;
  width: 100%;
  transform: translate(-50%, -50%);
  align-items: center;
  justify-content: center;
  z-index: 9999;
  opacity: 1;
  transition: all 15s linear;
  overflow: hidden;
}

#splash-screen.remove {
  animation: fadeout 0.7s forwards;
  z-index: 0;
}

@keyframes fadeout {
  to {
    opacity: 0;
    visibility: hidden;
  }
}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Figtree:ital,wght@0,300..900;1,300..900&family=Outfit:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
        <style suppressHydrationWarning>{splashScreenStyles}</style>
        {/* ApexCharts 3.53 crashes when legend hover tries to highlight a
            numeric pie/donut series. Its global config is merged into every
            chart, while local chart options remain free to override it. */}
        <Script id="apexcharts-global-config" strategy="beforeInteractive">
          {`window.Apex = window.Apex || {};
window.Apex.legend = window.Apex.legend || {};
window.Apex.legend.onItemHover = { highlightDataSeries: false };`}
        </Script>
      </head>
      <body className={figtree.className}>
        <div id="splash-screen">
          <Image
            alt="Logo"
            height={80}
            src={logoDark}
            style={{}}
            priority
          />
        </div>
        <NextTopLoader color="#604ae3" showSpinner={false} crawlSpeed={200} height={3} />
        <GlobalNavigationLoader />
        <div id="__next_splash">
          <AppProvidersWrapper>
            <DynamicFaviconLoader />
            {/* Monitor and maintain authentication session */}
            <SessionChecker />
            <Suspense fallback={null}>
              {children}
            </Suspense>
          </AppProvidersWrapper>
        </div>
      </body>
    </html>
  );
}
