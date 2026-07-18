'use client';

import { useCallback, startTransition } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

/**
 * A custom hook to manage active tab state synchronized with the URL query parameters.
 * Clicking browser back/forward buttons will automatically navigate between tabs.
 *
 * @param {string} [paramName='tab'] - The URL query parameter key (e.g., '?tab=details').
 * @param {string} [defaultTab=''] - The default tab to fall back to if the query param is not present.
 * @returns {[string, (tabName: string) => void]} A tuple containing the active tab name and a function to update the tab.
 *
 * @example
 *   const [activeTab, setActiveTab] = useTabState('tab', 'details');
 *
 *   return (
 *     <div>
 *       <button onClick={() => setActiveTab('details')} className={activeTab === 'details' ? 'active' : ''}>
 *         Details
 *       </button>
 *       <button onClick={() => setActiveTab('history')} className={activeTab === 'history' ? 'active' : ''}>
 *         History
 *       </button>
 *     </div>
 *   );
 */
export default function useTabState(paramName = 'tab', defaultTab = '', options = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Get current active tab or fall back to defaultTab
  const activeTab = searchParams.get(paramName) || defaultTab;

  const getPreservedParams = useCallback(() => {
    if (options.preserveParams) {
      return options.preserveParams;
    }
    // Default preserve params list:
    const params = ['company_id', 'company'];
    if (paramName === 'sub_tab' || paramName === 'subTab') {
      params.push('tab');
    }
    return params;
  }, [options.preserveParams, paramName]);

  const setTab = useCallback(
    (tabName) => {
      const currentParams = new URLSearchParams();
      const toPreserve = getPreservedParams();

      toPreserve.forEach((param) => {
        const val = searchParams.get(param);
        if (val) {
          currentParams.set(param, val);
        }
      });
      
      if (tabName && tabName !== defaultTab) {
        currentParams.set(paramName, tabName);
      } else {
        // Remove parameter if it matches the default tab to keep the URL clean
        currentParams.delete(paramName);
      }

      // Construct the new URL string
      const queryString = currentParams.toString();
      const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;

      // Use router.push wrapped in startTransition to prevent Suspense fallback
      startTransition(() => {
        router.push(nextUrl, { scroll: false });
      });
    },
    [router, pathname, searchParams, paramName, defaultTab, getPreservedParams]
  );

  return [activeTab, setTab];
}
