'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useBulkPagePermissions } from '@/hooks/usePermissions';

const PermissionsContext = createContext(null);

/**
 * Universal Permissions Provider
 */
export function PermissionsProvider({ children }) {
  // Pre-load all registered feature keys with 'view' permission to warm cache
  const allViewConfig = useMemo(() => {
    const config = {};
    Object.keys(FEATURES_REGISTRY).forEach((key) => {
      config[key] = ['view'];
    });
    return config;
  }, []);

  const { loading: isBulkLoading, hasPermission } = useBulkPagePermissions(allViewConfig);

  const value = useMemo(() => {
    const can = (featureKey, action = 'view') => {
      return Boolean(hasPermission(featureKey, action));
    };

    const canAccess = (featureKey) => {
      return can(featureKey, 'view');
    };

    const getModuleCan = (featureKey) => {
      const feature = FEATURES_REGISTRY[featureKey];
      const actions = feature?.actions || ['view', 'create', 'update', 'delete'];
      const result = {};
      actions.forEach((act) => {
        const camel = act.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
        result[camel] = can(featureKey, act);
      });
      return result;
    };

    return {
      can,
      canAccess,
      getModuleCan,
      isLoading: isBulkLoading,
    };
  }, [hasPermission, isBulkLoading]);

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  );
}

/**
 * Hook to read the permissions store
 */
export function usePermissionStore() {
  const context = useContext(PermissionsContext);
  if (!context) {
    // Return fallback graceful checker if context is not yet wrapped
    return {
      can: () => true,
      canAccess: () => true,
      getModuleCan: () => ({ view: true, create: true, update: true, delete: true }),
      isLoading: false,
    };
  }
  return context;
}

/**
 * Declarative module permissions hook that reads directly from moduleConfig.
 *
 * @param {object|string} configOrFeatureName
 * @returns {{ loading: boolean, can: Record<string, boolean> }}
 */
export function useFeaturePermissions(configOrFeatureName) {
  const featureName = typeof configOrFeatureName === 'string'
    ? configOrFeatureName
    : configOrFeatureName?.featureName;
  const actions = typeof configOrFeatureName === 'object'
    ? configOrFeatureName?.actions
    : undefined;

  return useModulePermissions(featureName, actions);
}

export default usePermissionStore;
