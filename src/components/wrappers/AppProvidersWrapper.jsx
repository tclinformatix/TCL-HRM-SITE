'use client'

import { useEffect, useState } from 'react';
import { Toaster, ToastBar, toast } from 'react-hot-toast';
import { QueryClientProvider } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/reactQuery';
import { LayoutProvider } from '@/context/useLayoutContext';
import { NotificationProvider } from '@/context/useNotificationContext';
import { BrandingProvider } from '@/context/BrandingContext';
import { AppNotificationProvider } from '@/context/AppNotificationContext';
import { NavigationHistoryProvider } from '@/context/NavigationHistoryContext';
import { PageTransitionProvider } from '@/context/PageTransitionContext';
import GlobalScrollReset from '@/components/utils/GlobalScrollReset';
import DynamicTitleLoader from '@/components/utils/DynamicTitleLoader';
import PagePerfMonitor from '@/components/utils/PagePerfMonitor';
import WebPushPrompt from '@/components/notifications/WebPushPrompt';
import { installApiToastInterceptor } from '@/utils/apiToastInterceptor';
import { installSearchPlaceholderFormatter } from '@/utils/domSearchPlaceholderFormatter';

const AppProvidersWrapper = ({ children }) => {
  const [queryClient] = useState(() => getQueryClient());

  useEffect(() => installApiToastInterceptor(), []);

  useEffect(() => {
    if (!document) return undefined;
    const nextSplashElement = document.querySelector('#__next_splash');
    const splashScreenElement = document.querySelector('#splash-screen');

    if (nextSplashElement?.hasChildNodes()) {
      splashScreenElement?.classList.add('remove');
    }

    if (nextSplashElement) {
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
            splashScreenElement?.classList.add('remove');
            observer.disconnect();
            break;
          }
        }
      });

      observer.observe(nextSplashElement, {
        childList: true,
        subtree: true,
      });

      return () => observer.disconnect();
    }
    return undefined;
  }, []);

  useEffect(() => installSearchPlaceholderFormatter(), []);

  // Prevent mouse wheel from incrementing/decrementing values on focused number inputs
  useEffect(() => {
    const handleWheelOnNumberInput = () => {
      const active = document.activeElement;
      if (active && active.tagName === 'INPUT' && active.type === 'number') {
        active.blur();
      }
    };

    window.addEventListener('wheel', handleWheelOnNumberInput, { passive: true });
    return () => {
      window.removeEventListener('wheel', handleWheelOnNumberInput);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <BrandingProvider>
        <LayoutProvider>
          <NotificationProvider>
            <AppNotificationProvider>
              <NavigationHistoryProvider>
                <PageTransitionProvider>
                  <GlobalScrollReset />
                  <DynamicTitleLoader />
                  <PagePerfMonitor />
                  <WebPushPrompt />
                  {children}
                </PageTransitionProvider>
              </NavigationHistoryProvider>
            </AppNotificationProvider>
            <Toaster
              position="top-right"
              reverseOrder={false}
              toastOptions={{
                duration: 5000,
                style: {
                  borderRadius: '10px',
                  background: 'var(--bs-card-bg, #ffffff)',
                  color: 'var(--bs-body-color, #1e293b)',
                  border: '1px solid var(--bs-border-color, #e2e8f0)',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15)',
                  fontSize: '13px',
                },
              }}
            >
              {(t) => (
                <ToastBar toast={t}>
                  {({ icon, message }) => (
                    <div className="d-flex align-items-center gap-2 w-100">
                      {icon}
                      <div className="flex-grow-1" style={{ wordBreak: 'break-word' }}>
                        {message}
                      </div>
                      {t.type !== 'loading' && (
                        <button
                          type="button"
                          onClick={() => toast.dismiss(t.id)}
                          className="btn-close-toast"
                          style={{
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                            padding: '3px',
                            marginLeft: '6px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'inherit',
                            opacity: 0.5,
                            borderRadius: '4px',
                            transition: 'opacity 0.15s ease, transform 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.opacity = '1'
                            e.currentTarget.style.transform = 'scale(1.1)'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.opacity = '0.5'
                            e.currentTarget.style.transform = 'scale(1)'
                          }}
                          aria-label="Close toast notification"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                          </svg>
                        </button>
                      )}
                    </div>
                  )}
                </ToastBar>
              )}
            </Toaster>
          </NotificationProvider>
        </LayoutProvider>
      </BrandingProvider>
    </QueryClientProvider>
  )
}

export default AppProvidersWrapper
