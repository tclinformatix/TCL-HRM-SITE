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
          view: true,
          create: true,
          update: true,
          delete: true,
          bulkUploadExcel: true,
          bulkUploadCsv: true,
          bulkUploadJson: true,
          bulk_upload_excel: true,
          bulk_upload_csv: true,
          bulk_upload_json: true,
          'bulk-upload-excel': true,
          'bulk-upload-csv': true,
          'bulk-upload-json': true,
          bulkUpload: true,
          bulk_upload: true,
          'bulk-upload': true,
          export: true,
          auditView: true,
          auditViewModel: true,
        };
        actions.forEach((a) => {
          res[a] = true;
          res[a.replace(/-([a-z])/g, (_, l) => l.toUpperCase())] = true;
          res[a.replace(/-/g, '_')] = true;
        });
        return res;
      },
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
