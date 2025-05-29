'use client';

import { SessionProvider } from 'next-auth/react';
import { useEffect } from 'react';
import { ToastContainer } from 'react-toastify';
import { DEFAULT_PAGE_TITLE } from '@/context/constants';
import dynamic from 'next/dynamic';

const LayoutProvider = dynamic(() => import('@/context/useLayoutContext').then(mod => mod.LayoutProvider), {
  ssr: false
});
import { NotificationProvider } from '@/context/useNotificationContext';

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

      // Check immediately if children exist
      if (nextSplashElement?.hasChildNodes()) {
        splashScreenElement?.classList.add('remove');
      }

      // Set up MutationObserver to watch for DOM changes
      if (nextSplashElement) {
        const observer = new MutationObserver((mutations) => {
          mutations.forEach((mutation) => {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
              splashScreenElement?.classList.add('remove');
              // Optionally disconnect after first trigger if you only need it once
              observer.disconnect();
            }
          });
        });

        // Start observing
        observer.observe(nextSplashElement, {
          childList: true,
          subtree: true
        });

        // Cleanup function to disconnect observer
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
      <LayoutProvider>
        <NotificationProvider>
          {children}
          <ToastContainer theme="colored" />
        </NotificationProvider>
      </LayoutProvider>
    </SessionProvider>
  );
};

export default AppProvidersWrapper;