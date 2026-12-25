'use client';

import { showToast } from '@/utils/toast';
import { perfMonitor } from '@/utils/perfMonitor';

const INTERCEPTOR_MARKER = Symbol.for('nexora.apiToastInterceptor');

const shouldExcludeToast = (url) => {
  if (!url) return true;
  if (typeof window !== 'undefined' && window.__suppressInterceptorToast) return true;
  const lowerUrl = String(url).toLowerCase();

  // Nexora AI renders inline errors/replies in its own panel; mutating-request toasts are pure noise.
  if (lowerUrl.includes('/api/nexora-ai/')) return true;
  // Dry-run preview endpoints save nothing.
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

/**
 * Installs a single idempotent `window.fetch` wrapper that records API timings
 * in `perfMonitor` and emits toast notifications for successful mutations.
 * Returns a cleanup callback that restores the previous `fetch` reference.
 */
export function installApiToastInterceptor() {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return () => {};
  }

  const currentFetch = window.fetch;
  if (currentFetch[INTERCEPTOR_MARKER]) {
    return () => {};
  }

  const wrappedFetch = async (input, init) => {
    const reqUrl = typeof input === 'string' ? input : input?.url;
    const reqMethod = init?.method || (typeof input === 'object' && input?.method) || 'GET';
    const reqStart = typeof performance !== 'undefined' ? performance.now() : Date.now();

    let response;
    try {
      response = await currentFetch(input, init);
    } catch (err) {
      const reqDuration = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - reqStart;
      perfMonitor.recordApiCall({
        url: reqUrl,
        method: reqMethod,
        status: 0,
        durationMs: reqDuration,
        ok: false,
      });
      throw err;
    }

    const reqDuration = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - reqStart;
    perfMonitor.recordApiCall({
      url: reqUrl,
      method: reqMethod,
      status: response.status,
      durationMs: reqDuration,
      ok: response.ok,
    });

    if (response.ok) {
      const normalizedMethod = String(reqMethod).toUpperCase();
      if (normalizedMethod !== 'GET' && !shouldExcludeToast(reqUrl)) {
        let successMsg = '';
        const contentType = response.headers.get('content-type');

        if (contentType && contentType.includes('application/json') && response.status !== 204) {
          try {
            const data = await response.clone().json();
            if (data?.error || data?.errors) {
              return response;
            }
            successMsg = data?.message || data?.detail || data?.success_message || data?.msg;
          } catch {
            // Ignore JSON parse errors on non-JSON payloads
          }
        }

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

    return response;
  };

  wrappedFetch[INTERCEPTOR_MARKER] = true;
  window.fetch = wrappedFetch;

  return () => {
    if (window.fetch === wrappedFetch) {
      window.fetch = currentFetch;
    }
  };
}
