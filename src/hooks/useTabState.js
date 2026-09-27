'use client';

import { useCallback, useState, useEffect, startTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/**
 * A custom hook to manage active tab state synchronized with the URL query parameters.
 * Clicking browser back/forward buttons will automatically navigate between tabs.
 *
 * @param {string} [paramName='tab'] - The URL query parameter key (e.g., '?tab=details').
 * @param {string} [defaultTab=''] - The default tab to fall back to if the query param is not present.
 * @param {object} [options]
 * @param {string[]} [options.validTabs] - Known tab keys. A URL naming anything else
 *   falls back to `defaultTab` instead of rendering nothing: pages pick their body
 *   with a chain of `activeTab === '...'` comparisons ending in `null`, so a typo or
 *   a stale link produced a blank card with no tab highlighted and no way back.
 * @returns {[string, (tabName: string) => void]} A tuple containing the active tab name and a function to update the tab.
 */
export default function useTabState(paramName = 'tab', defaultTab = '', options = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Local state initialized from searchParams or defaultTab
  const isKnown = useCallback(
    (tab) => !options.validTabs || options.validTabs.includes(tab),
    [options.validTabs],
  );

  const [activeTab, setActiveTabState] = useState(() => {
    const fromUrl = searchParams.get(paramName) || defaultTab;
    return isKnown(fromUrl) ? fromUrl : defaultTab;
  });

  // Keep state synchronized if searchParams changes (e.g. browser back/forward buttons or router updates)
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

      if (tabName) {
        currentParams.set(paramName, tabName);
      } else {
        currentParams.delete(paramName);
      }

      // Construct the new URL string
      const queryString = currentParams.toString();
      const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;

      // Update the browser URL via Next.js router without triggering scroll jump
      startTransition(() => {
        router.replace(nextUrl, { scroll: false });
      });
    },
    [pathname, router, paramName, defaultTab, getPreservedParams]
  );

  return [activeTab, setTab];
}
