'use client';

import { useCallback, useState, useEffect, useMemo, startTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { usePermissionStore } from '@/context/PermissionsStore';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import { useBulkPagePermissions } from '@/hooks/usePermissions';

/**
 * Evaluates whether a tab descriptor is permitted based on RBAC permissions and visibility.
 *
 * @param {object} tab - Tab descriptor object
 * @param {object} can - User permissions object
 * @param {object} [record] - Optional entity record
 * @param {object} [permissionStore] - Optional global permission store
 * @returns {boolean}
 */
export const checkTabPermission = (tab, can = {}, record = null, permissionStore = null) => {
  if (!tab) return false;

  // 1. Check explicit visibility guard
  if (tab.visible !== undefined) {
    const isVisible =
      typeof tab.visible === 'function' ? tab.visible({ can, record }) : tab.visible;
    if (!isVisible) return false;
  }

  // 2. Separate Feature Permission (Independent RBAC via permissionStore)
  const featureKey = tab.feature || tab.config?.featureName;
  if (featureKey && permissionStore) {
    const action = tab.permission || 'view';
    if (typeof action === 'function') {
      const featureCan = permissionStore.getModuleCan(featureKey);
      return Boolean(action(featureCan));
    }
    return Boolean(permissionStore.can(featureKey, action));
  }

  // 3. Inherited RBAC permission rule
  if (tab.permission !== undefined) {
    if (typeof tab.permission === 'function') {
      return Boolean(tab.permission(can));
    }
    if (typeof tab.permission === 'string') {
      return Boolean(can[tab.permission]);
    }
    if (typeof tab.permission === 'boolean') {
      return tab.permission;
    }
  }

  // Default accessible if no restrictions are declared
  return true;
};

/**
 * useTabNavigation
 *
 * Universal Tab Navigation Hook with URL Synchronization, Zero-Loss State Preservation,
 * and Declarative RBAC Auto-Fallback.
 *
 * @param {object} options
 * @param {string} [options.tabKey='tab'] - Query parameter name in URL (e.g. ?tab=schedule)
 * @param {Array<object>} [options.tabs=[]] - Declared tab descriptors ({ key, label, permission, visible, ... })
 * @param {object} [options.can={}] - Current user RBAC permissions object
 * @param {object} [options.record=null] - Optional entity record for dynamic visibility/badge evaluation
 * @param {string} [options.defaultTab] - Optional explicit default tab key (falls back to 1st permitted tab)
 * @param {string[]} [options.preserveParams] - Optional allowlist of query param keys to preserve across tab switches (e.g. ['company_id', 'company']). When omitted, all query params are preserved.
 * @param {Function} [options.onTabChange] - Optional callback triggered when active tab transitions
 * @returns {{
 *   activeTab: string,
 *   setActiveTab: (nextTab: string) => void,
 *   permittedTabs: Array<object>,
 *   permittedKeys: Array<string>,
 *   activeTabConfig: object|null,
 *   isTabPermitted: (key: string) => boolean
 * }}
 */
export function useTabNavigation({
  tabKey = 'tab',
  tabs = [],
  can = {},
  record = null,
  defaultTab = '',
  preserveParams,
  onTabChange,
} = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const permissionStore = usePermissionStore();

  // Normalize tabs to ensure both 'key' and legacy 'eventKey' work seamlessly
  const normalizedTabs = useMemo(() => {
    return tabs.map((t) => (t.key ? t : { ...t, key: t.eventKey }));
  }, [tabs]);

  // Resolve scoped RBAC permissions directly via useBulkPagePermissions when PermissionsProvider is not mounted
  const needsScopedBulkFetch = Boolean(permissionStore?.isUnmountedFallback);
  const tabFeaturesConfig = useMemo(() => {
    if (!needsScopedBulkFetch) return {};
    const cfg = {};
    normalizedTabs.forEach((tab) => {
      const featureKey = tab.feature || tab.config?.featureName;
      if (!featureKey) return;
      const registryEntry = FEATURES_REGISTRY[featureKey];
      const baseActions =
        tab.config?.listPermissions ||
        tab.config?.actions ||
        registryEntry?.actions ||
        ['view', 'create', 'update', 'delete', 'export', 'audit-view', 'audit-view-model'];
      const extraAction = typeof tab.permission === 'string' ? [tab.permission] : [];
      cfg[featureKey] = Array.from(new Set([...(cfg[featureKey] || []), ...baseActions, ...extraAction]));
    });
    return cfg;
  }, [needsScopedBulkFetch, normalizedTabs]);

  const hasScopedTabFeatures = Object.keys(tabFeaturesConfig).length > 0;
  const {
    permissions: scopedPermissions,
    loading: scopedLoading,
    hasPermission: hasScopedPermission,
  } = useBulkPagePermissions(hasScopedTabFeatures ? tabFeaturesConfig : {});

  const effectivePermissionStore = useMemo(() => {
    if (!needsScopedBulkFetch || !hasScopedTabFeatures) {
      return permissionStore;
    }
    return {
      isLoading: scopedLoading,
      can: (featureKey, action = 'view') => Boolean(hasScopedPermission(featureKey, action)),
      canAccess: (featureKey) => Boolean(hasScopedPermission(featureKey, 'view')),
      getModuleCan: (featureKey) => {
        const actions = tabFeaturesConfig[featureKey] || ['view', 'create', 'update', 'delete', 'export'];
        const out = {};
        actions.forEach((act) => {
          const allowed = Boolean(hasScopedPermission(featureKey, act));
          out[act] = allowed;
          out[act.replace(/-([a-z])/g, (_, l) => l.toUpperCase())] = allowed;
          out[act.replace(/-/g, '_')] = allowed;
        });
        const hasBulk = Boolean(
          out.bulkUploadExcel ||
          out.bulkUploadCsv ||
          out.bulkUploadJson ||
          out['bulk-upload'] ||
          out.bulkUpload
        );
        out.bulkUpload = hasBulk;
        out.bulk_upload = hasBulk;
        out['bulk-upload'] = hasBulk;
        return out;
      },
      permissions: scopedPermissions,
    };
  }, [needsScopedBulkFetch, hasScopedTabFeatures, permissionStore, scopedLoading, hasScopedPermission, tabFeaturesConfig, scopedPermissions]);

  // 1. Compute Permitted Tabs
  const permittedTabs = useMemo(() => {
    return normalizedTabs.filter((tab) => checkTabPermission(tab, can, record, effectivePermissionStore));
  }, [normalizedTabs, can, record, effectivePermissionStore]);

  const permittedKeys = useMemo(() => {
    return permittedTabs.map((t) => t.key);
  }, [permittedTabs]);

  // 2. Compute Initial Fallback Tab
  const resolvedDefaultTab = useMemo(() => {
    if (defaultTab && permittedKeys.includes(defaultTab)) {
      return defaultTab;
    }
    return permittedKeys[0] || '';
  }, [defaultTab, permittedKeys]);

  // 3. Current URL Tab Value
  const urlTab = searchParams ? searchParams.get(tabKey) : null;

  // 4. Resolve Active Tab (URL tab if valid & permitted, else fallback)
  const resolvedActiveTab = useMemo(() => {
    if (urlTab && permittedKeys.includes(urlTab)) {
      return urlTab;
    }
    return resolvedDefaultTab;
  }, [urlTab, permittedKeys, resolvedDefaultTab]);

  const [activeTab, setActiveTabState] = useState(resolvedActiveTab);

  // Sync internal state when URL or permissions change
  useEffect(() => {
    setActiveTabState(resolvedActiveTab);
  }, [resolvedActiveTab]);

  // 5. URL Updater Function (preserves all params by default, or only allowlisted preserveParams when provided)
  const updateUrl = useCallback(
    (nextTabKey) => {
      const existingParams =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search)
          : new URLSearchParams(searchParams ? searchParams.toString() : '');

      let currentParams;
      if (Array.isArray(preserveParams)) {
        currentParams = new URLSearchParams();
        preserveParams.forEach((key) => {
          const val = existingParams.get(key);
          if (val !== null && val !== '') {
            currentParams.set(key, val);
          }
        });
      } else {
        currentParams = existingParams;
      }

      if (nextTabKey) {
        currentParams.set(tabKey, nextTabKey);
      } else {
        currentParams.delete(tabKey);
      }

      const queryString = currentParams.toString();
      const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;

      startTransition(() => {
        router.replace(nextUrl, { scroll: false });
      });
    },
    [pathname, router, searchParams, tabKey, preserveParams]
  );

  // 6. Security & Typo Guard: If URL tab is invalid or forbidden, auto-redirect to permitted fallback
  const permissionsPending = Boolean(hasScopedTabFeatures && scopedLoading);
  useEffect(() => {
    if (!permissionsPending && urlTab && !permittedKeys.includes(urlTab) && resolvedDefaultTab) {
      updateUrl(resolvedDefaultTab);
    }
  }, [permissionsPending, urlTab, permittedKeys, resolvedDefaultTab, updateUrl]);

  // 7. Transition Tab
  const setActiveTab = useCallback(
    (nextTabKey) => {
      if (!nextTabKey || nextTabKey === activeTab) return;
      if (!permittedKeys.includes(nextTabKey)) return;

      const prev = activeTab;
      setActiveTabState(nextTabKey);
      updateUrl(nextTabKey);
      onTabChange?.(nextTabKey, prev);
    },
    [activeTab, permittedKeys, updateUrl, onTabChange]
  );

  // 8. Find Active Tab Descriptor
  const activeTabConfig = useMemo(() => {
    return permittedTabs.find((t) => t.key === activeTab) || null;
  }, [permittedTabs, activeTab]);

  const isTabPermitted = useCallback(
    (key) => permittedKeys.includes(key),
    [permittedKeys]
  );

  return {
    activeTab,
    setActiveTab,
    permittedTabs,
    permittedKeys,
    activeTabConfig,
    isTabPermitted,
    permissionStore: effectivePermissionStore,
    permissionsLoading: permissionsPending,
  };
}

export default useTabNavigation;
