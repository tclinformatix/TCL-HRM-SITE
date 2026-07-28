'use client';

import { useCallback, useState, useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/**
 * A custom hook to manage active tab state synchronized with the URL query parameters.
 * Clicking browser back/forward buttons will automatically navigate between tabs.
 *
 * @param {string} [paramName='tab'] - The URL query parameter key (e.g., '?tab=details').
 * @param {string} [defaultTab=''] - The default tab to fall back to if the query param is not present.
 * @returns {[string, (tabName: string) => void]} A tuple containing the active tab name and a function to update the tab.
 */
export default function useTabState(paramName = 'tab', defaultTab = '', options = {}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Local state initialized from searchParams or defaultTab
  const [activeTab, setActiveTabState] = useState(() => {
    return searchParams.get(paramName) || defaultTab;
  });

  // Keep state synchronized if searchParams changes (e.g. browser back/forward buttons)
  const urlTab = searchParams.get(paramName) || defaultTab;
  useEffect(() => {
    setActiveTabState(urlTab);
  }, [urlTab]);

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
      // Update local state immediately for instant UI feedback
      setActiveTabState(tabName);

      const currentParams = new URLSearchParams(window.location.search);
      const toPreserve = getPreservedParams();

      // Extract current values for preserved params
      const preservedValues = {};
      toPreserve.forEach((param) => {
        const val = currentParams.get(param);
        if (val) {
          preservedValues[param] = val;
        }
      });

      // Clear parameters and restore only the preserved ones
      for (const key of Array.from(currentParams.keys())) {
        currentParams.delete(key);
      }
      Object.entries(preservedValues).forEach(([k, v]) => {
        currentParams.set(k, v);
      });

      if (tabName && tabName !== defaultTab) {
        currentParams.set(paramName, tabName);
      } else {
        currentParams.delete(paramName);
      }

      // Construct the new URL string
      const queryString = currentParams.toString();
      const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;

      // Update the browser URL without triggering route change scroll behavior or page reload
      window.history.replaceState(null, '', nextUrl);
    },
    [pathname, paramName, defaultTab, getPreservedParams]
  );

  return [activeTab, setTab];
}
