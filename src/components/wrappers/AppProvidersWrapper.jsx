'use client'

import { SessionProvider } from 'next-auth/react';
import { useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import dynamic from 'next/dynamic';

const LayoutProvider = dynamic(() => import('@/context/useLayoutContext').then(mod => mod.LayoutProvider), {
  ssr: false
});
import { NotificationProvider } from '@/context/useNotificationContext';
import { MenuPermissionProvider } from '@/context/MenuPermissionContext';
import { BrandingProvider } from '@/context/BrandingContext';
import { AppNotificationProvider } from '@/context/AppNotificationContext';
import { NavigationHistoryProvider } from '@/context/NavigationHistoryContext';
import GlobalScrollReset from '@/components/utils/GlobalScrollReset';
import DynamicTitleLoader from '@/components/utils/DynamicTitleLoader';
import { showToast } from '@/utils/toast';


const AppProvidersWrapper = ({ children }) => {

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const originalFetch = window.fetch;

      const shouldExclude = (url) => {
        if (!url) return true;
        if (typeof window !== 'undefined' && window.__suppressInterceptorToast) return true;
        const lowerUrl = url.toLowerCase();
        return (
          lowerUrl.includes('/auth/') ||
          lowerUrl.includes('/permission-check/') ||
          lowerUrl.includes('/menu-initialize') ||
          lowerUrl.includes('/notification/') ||
          lowerUrl.includes('/get-task-status') ||
          lowerUrl.includes('/fetch-') ||
          lowerUrl.includes('/get-') ||
          lowerUrl.includes('/payroll-records/update/')
        );
      };

      window.fetch = async (input, init) => {
        const response = await originalFetch(input, init);

        if (response.ok) {
          const method = init?.method || (typeof input === 'object' && input?.method) || 'GET';
          const normalizedMethod = String(method).toUpperCase();

          if (normalizedMethod !== 'GET') {
            const url = typeof input === 'string' ? input : input?.url;

            if (!shouldExclude(url)) {
              let successMsg = '';
              const contentType = response.headers.get('content-type');

              if (contentType && contentType.includes('application/json') && response.status !== 204) {
                try {
                  const clonedResponse = response.clone();
                  const data = await clonedResponse.json();
                  if (data?.error || data?.errors) {
                    return response;
                  }
                  successMsg = data?.message || data?.detail || data?.success_message || data?.msg;
                } catch (e) {
                  // Ignore JSON parse errors
                }
              }

              // Fallback to generic message based on method if no message in body
              if (!successMsg || typeof successMsg !== 'string' || successMsg.trim() === '') {
                if (normalizedMethod === 'DELETE') {
                  successMsg = 'Deleted successfully';
                } else if (normalizedMethod === 'PUT' || normalizedMethod === 'PATCH') {
                  successMsg = 'Updated successfully';
                } else if (normalizedMethod === 'POST') {
                  successMsg = 'Action completed successfully';
                }
              }

              if (successMsg && typeof successMsg === 'string' && successMsg.trim() !== '') {
                const timeoutId = setTimeout(() => {
                  showToast(successMsg, 'success', { __isFromInterceptor: true });
                  if (window.__pendingInterceptorToasts) {
                    window.__pendingInterceptorToasts = window.__pendingInterceptorToasts.filter((t) => t.id !== timeoutId);
                  }
                }, 150);

                window.__pendingInterceptorToasts = window.__pendingInterceptorToasts || [];
                window.__pendingInterceptorToasts.push({
                  id: timeoutId,
                  cancel: () => clearTimeout(timeoutId),
                });
              }
            }
          }
        }

        return response;
      };

      return () => {
        window.fetch = originalFetch;
      };
    }
  }, []);

  useEffect(() => {
    if (document) {
      const nextSplashElement = document.querySelector('#__next_splash')
      const splashScreenElement = document.querySelector('#splash-screen')

      if (nextSplashElement?.hasChildNodes()) {
        splashScreenElement?.classList.add('remove')
      }

      if (nextSplashElement) {
        const observer = new MutationObserver((mutations) => {
          mutations.forEach((mutation) => {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
              splashScreenElement?.classList.add('remove')
              observer.disconnect()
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

  }, []);

  useEffect(() => {
    const capitalizeWords = (str) => {
      if (!str || typeof str !== 'string') return str;
      return str.replace(/(^|[^a-zA-Z0-9])([a-z])/g, (match, p1, p2) => p1 + p2.toUpperCase());
    };

    const formatSearchPlaceholder = (input) => {
      let placeholder = input.getAttribute('placeholder') || input.placeholder;
      if (!placeholder) return;

      const lower = placeholder.toLowerCase();
      
      const isSearch = (
        lower.startsWith('search') ||
        input.closest('.search-bar') ||
        (input.closest('.input-group') && (
          input.closest('.input-group').innerHTML.includes('magnifer') || 
          input.closest('.input-group').innerHTML.includes('magnifier')
        )) ||
        (input.closest('.card-header') && !lower.includes('date') && !lower.startsWith('enter') && !lower.startsWith('select'))
      );

      let newPlaceholder = placeholder;

      if (isSearch) {
        // Ensure consistent compact sizing (size="sm") for all search boxes globally
        const inputGroup = input.closest('.input-group');
        if (inputGroup) {
          if (!inputGroup.classList.contains('input-group-sm')) {
            inputGroup.classList.add('input-group-sm');
          }
          inputGroup.querySelectorAll('.btn').forEach((btn) => {
            if (!btn.classList.contains('btn-sm')) {
              btn.classList.add('btn-sm');
            }
          });
        }

        if (!lower.startsWith('search by') && lower !== 'search' && lower !== 'search...' && lower !== 'search…') {
          if (lower.startsWith('search ')) {
            newPlaceholder = 'Search by ' + placeholder.slice(7);
          } else {
            newPlaceholder = 'Search by ' + placeholder;
          }
        }
      }

      const capitalized = capitalizeWords(newPlaceholder);

      if (input.placeholder !== capitalized) {
        input.placeholder = capitalized;
      }
    };

    const formatAll = () => {
      document.querySelectorAll('input, textarea').forEach(formatSearchPlaceholder);
    };

    formatAll();

    const observer = new MutationObserver(() => {
      formatAll();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['placeholder']
    });

    const handleMouseOver = (e) => {
      const target = e.target;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        const placeholder = target.placeholder;
        if (placeholder) {
          if (!target.title || target.dataset.isPlaceholderTitle === 'true' || target.title === placeholder) {
            target.title = placeholder;
            target.dataset.isPlaceholderTitle = 'true';
          }
        }
      }
    };

    document.addEventListener('mouseover', handleMouseOver);
    return () => {
      observer.disconnect();
      document.removeEventListener('mouseover', handleMouseOver);
    };
  }, []);

  return (
    <SessionProvider>
      <BrandingProvider>
        <LayoutProvider>
          <NotificationProvider>
            <AppNotificationProvider>
              <MenuPermissionProvider>
                <NavigationHistoryProvider>
                  <GlobalScrollReset />
                  <DynamicTitleLoader />
                  {children}
                </NavigationHistoryProvider>
              </MenuPermissionProvider>
            </AppNotificationProvider>
            <Toaster position="top-right" reverseOrder={false} toastOptions={{ duration: 5000 }} />
          </NotificationProvider>
        </LayoutProvider>
      </BrandingProvider>
    </SessionProvider>
  )
}

export default AppProvidersWrapper
