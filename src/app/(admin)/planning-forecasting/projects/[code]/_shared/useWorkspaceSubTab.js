'use client';

import { useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useWorkspaceScope } from '@/core';

/**
 * URL-synced `?sub_tab=` state backed by CrudWorkspaceHub's `patchScopeUrl`
 * for tabs that render a shared entity header (Schedule / Budget / Forecast / Scope)
 * above their inner sub-tabs.
 */
export default function useWorkspaceSubTab(validKeys = [], defaultKey = '') {
  const searchParams = useSearchParams();
  const { patchScopeUrl } = useWorkspaceScope();

  const raw = searchParams?.get?.('sub_tab') || '';
  const activeSubTab = validKeys.includes(raw) ? raw : defaultKey || validKeys[0] || '';

  const setActiveSubTab = useCallback(
    (nextKey) => {
      if (!nextKey || !validKeys.includes(nextKey)) return;
      patchScopeUrl?.({ sub_tab: nextKey });
    },
    [patchScopeUrl, validKeys]
  );

  return [activeSubTab, setActiveSubTab];
}
