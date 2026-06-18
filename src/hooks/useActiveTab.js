'use client';

import useTabState from './useTabState';

/**
 * A custom hook to manage active tab state synchronized with the URL query parameters.
 *
 * @param {string} [paramName='tab'] - The URL query parameter key.
 * @param {string} [defaultTab=''] - The default tab to fall back to.
 * @returns {[string, (tabName: string) => void]} A tuple containing the active tab name and a function to update the tab.
 */
export default function useActiveTab(paramName = 'tab', defaultTab = '') {
  return useTabState(paramName, defaultTab);
}
