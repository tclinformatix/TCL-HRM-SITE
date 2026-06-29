import logoDark from '@/assets/images/logo-dark.png';
import AppProvidersWrapper from '@/components/wrappers/AppProvidersWrapper';
import { Figtree } from 'next/font/google';
import Image from 'next/image';
import NextTopLoader from 'nextjs-toploader';
import '@/assets/scss/app.scss';
import { DEFAULT_PAGE_TITLE } from '@/context/constants';
import MenuAPIInitializer from '@/components/guards/MenuAPIInitializer';
import DynamicFaviconLoader from '@/components/utils/DynamicFaviconLoader';
import SessionChecker from '@/components/guards/SessionChecker';

const figtree = Figtree({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  display: 'swap'
});

export const metadata = {
  title: {
    template: '%s | NEXORA',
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
        <style suppressHydrationWarning>{splashScreenStyles}</style>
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
        <NextTopLoader color="#604ae3" showSpinner={false} />
        <div id="__next_splash">
          <AppProvidersWrapper>
            <DynamicFaviconLoader />
            {/* Monitor and maintain authentication session */}
            <SessionChecker />
            {/* Initialize Menu API on app startup */}
            <MenuAPIInitializer />
            {children}
          </AppProvidersWrapper>
        </div>
      </body>
    </html>
  );
}