'use client'

import { useEffect, useState } from 'react';
import { Toaster, ToastBar, toast } from 'react-hot-toast';
import dynamic from 'next/dynamic';
import { QueryClientProvider } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/reactQuery';

const LayoutProvider = dynamic(() => import('@/context/useLayoutContext').then(mod => mod.LayoutProvider), {
  ssr: false
});
import { NotificationProvider } from '@/context/useNotificationContext';
import { MenuPermissionProvider } from '@/context/MenuPermissionContext';
import { BrandingProvider } from '@/context/BrandingContext';
import { AppNotificationProvider } from '@/context/AppNotificationContext';
import { NavigationHistoryProvider } from '@/context/NavigationHistoryContext';
import { PageTransitionProvider } from '@/context/PageTransitionContext';
import GlobalScrollReset from '@/components/utils/GlobalScrollReset';
import DynamicTitleLoader from '@/components/utils/DynamicTitleLoader';
import WebPushPrompt from '@/components/notifications/WebPushPrompt';
import { showToast } from '@/utils/toast';


const AppProvidersWrapper = ({ children }) => {
  const [queryClient] = useState(() => getQueryClient());

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const originalFetch = window.fetch;

      const shouldExclude = (url) => {
        if (!url) return true;
        if (typeof window !== 'undefined' && window.__suppressInterceptorToast) return true;
        const lowerUrl = url.toLowerCase();

        // Nexora AI speaks for itself. Every turn of a conversation is a POST
        // -- create the thread, stream the reply, upload an attachment -- so
        // the generic rule below would pop "Action completed successfully"
        // after each answer. The panel already shows the reply as it arrives
        // and renders its own errors inline, so a toast on top is pure noise.
        if (lowerUrl.includes('/api/nexora-ai/')) return true;

        // A dry run (e.g. bulk emergency records' "Check rows") saves nothing, so a
        // success toast would claim an action that did not happen.
        if (lowerUrl.includes('preview=true')) return true;

        return (
          lowerUrl.includes('/auth/') ||
          lowerUrl.includes('/permission-check/') ||
          lowerUrl.includes('/menu-initialize') ||
          lowerUrl.includes('/notification/') ||
          lowerUrl.includes('/get-task-status') ||
          lowerUrl.includes('/fetch-') ||
          lowerUrl.includes('/get-') ||
          lowerUrl.includes('/payroll-records/update/') ||
          lowerUrl.includes('/salary-structures/compare/')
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
      return str
        .replace(/(^|[^\w'’])([a-z])/g, (match, p1, p2) => p1 + p2.toUpperCase())
        .replace(/([a-zA-Z]['’])([A-Z])/g, (match, p1, p2) => p1 + p2.toLowerCase());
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
              <MenuPermissionProvider>
                <NavigationHistoryProvider>
                  <PageTransitionProvider>
                    <GlobalScrollReset />
                    <DynamicTitleLoader />
                    <WebPushPrompt />
                    {children}
                  </PageTransitionProvider>
                </NavigationHistoryProvider>
              </MenuPermissionProvider>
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
