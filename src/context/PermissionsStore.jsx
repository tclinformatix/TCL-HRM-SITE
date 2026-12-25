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
      const rawActions = feature?.actions || ['view', 'create', 'update', 'delete', 'export'];
      const actions = Array.from(new Set([
        ...rawActions,
        'bulk-upload-excel',
        'bulk-upload-csv',
        'bulk-upload-json',
      ]));
      const result = {};
      actions.forEach((act) => {
        const allowed = can(featureKey, act);
        const camel = act.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
        const snake = act.replace(/-/g, '_');
        result[act] = allowed;
        result[camel] = allowed;
        result[snake] = allowed;
      });
      const hasBulk = Boolean(
        result.bulkUploadExcel ||
        result.bulkUploadCsv ||
        result.bulkUploadJson ||
        result['bulk-upload'] ||
        result.bulkUpload
      );
      result.bulkUpload = hasBulk;
      result.bulk_upload = hasBulk;
      result['bulk-upload'] = hasBulk;
      return result;
    };

    return {
      can,
      canAccess,
      getModuleCan,
      isLoading: isBulkLoading,
      isUnmountedFallback: false,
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
    // Fail-closed fallback when PermissionsProvider is not mounted.
    // Callers needing independent tab-level RBAC resolve scoped permissions via useBulkPagePermissions.
    return {
      can: () => false,
      canAccess: () => false,
      getModuleCan: (featureKey) => {
        const feature = FEATURES_REGISTRY[featureKey];
        const rawActions = feature?.actions || ['view', 'create', 'update', 'delete', 'export'];
        const actions = Array.from(new Set([
          ...rawActions,
          'bulk-upload-excel',
          'bulk-upload-csv',
          'bulk-upload-json',
        ]));
        const res = {
          view: false,
          create: false,
          update: false,
          delete: false,
          bulkUploadExcel: false,
          bulkUploadCsv: false,
          bulkUploadJson: false,
          bulk_upload_excel: false,
          bulk_upload_csv: false,
          bulk_upload_json: false,
          'bulk-upload-excel': false,
          'bulk-upload-csv': false,
          'bulk-upload-json': false,
          bulkUpload: false,
          bulk_upload: false,
          'bulk-upload': false,
          export: false,
          auditView: false,
          auditViewModel: false,
        };
        actions.forEach((a) => {
          res[a] = false;
          res[a.replace(/-([a-z])/g, (_, l) => l.toUpperCase())] = false;
          res[a.replace(/-/g, '_')] = false;
        });
        return res;
      },
      isLoading: false,
      isUnmountedFallback: true,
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
export function useFeaturePermissions(configOrFeatureName, explicitActions) {
  const featureName = typeof configOrFeatureName === 'string'
    ? configOrFeatureName
    : (configOrFeatureName?.featureName || configOrFeatureName?.feature || configOrFeatureName?.key);
  const actions = Array.isArray(explicitActions)
    ? explicitActions
    : typeof configOrFeatureName === 'object'
      ? (configOrFeatureName?.scopedPermissions || configOrFeatureName?.listPermissions || configOrFeatureName?.actions)
      : undefined;

  return useModulePermissions(featureName, actions);
}

export default usePermissionStore;
