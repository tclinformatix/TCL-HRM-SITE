'use client';

import { SessionProvider } from 'next-auth/react';
import { useEffect } from 'react';

import { DEFAULT_PAGE_TITLE } from '@/context/constants';
import dynamic from 'next/dynamic';

const LayoutProvider = dynamic(() => import('@/context/useLayoutContext').then(mod => mod.LayoutProvider), {
  ssr: false
});
import { NotificationProvider } from '@/context/useNotificationContext';
import { MenuPermissionProvider } from '@/context/MenuPermissionContext';
import { BrandingProvider } from '@/context/BrandingContext';
import { AppNotificationProvider } from '@/context/AppNotificationContext';
import { Toaster } from 'react-hot-toast';

const AppProvidersWrapper = ({ children }) => {
  const handleChangeTitle = () => {
    if (document.visibilityState == 'hidden')
      document.title = 'Please come back 🥺';
    else
      document.title = DEFAULT_PAGE_TITLE;
  };

  useEffect(() => {
    if (document) {
      const nextSplashElement = document.querySelector('#__next_splash');
      const splashScreenElement = document.querySelector('#splash-screen');

      if (nextSplashElement?.hasChildNodes()) {
        splashScreenElement?.classList.add('remove');
      }

      if (nextSplashElement) {
        const observer = new MutationObserver((mutations) => {
          mutations.forEach((mutation) => {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
              splashScreenElement?.classList.add('remove');
              observer.disconnect();
            }
          });
        });

        observer.observe(nextSplashElement, {
          childList: true,
          subtree: true
        });

        return () => {
          observer.disconnect();
        };
      }
    }

    document.addEventListener('visibilitychange', handleChangeTitle);

    return () => {
      document.removeEventListener('visibilitychange', handleChangeTitle);
    };
  }, []);

  return (
    <SessionProvider>
      <BrandingProvider>
        <LayoutProvider>
          <NotificationProvider>
            <AppNotificationProvider>
              <MenuPermissionProvider>
                {children}
              </MenuPermissionProvider>
            </AppNotificationProvider>
            <Toaster position="top-right" reverseOrder={false} />
          </NotificationProvider>
        </LayoutProvider>
      </BrandingProvider>
    </SessionProvider>
  );
};

export default AppProvidersWrapper;