import { useMemo } from 'react';

/**
 * Permissions for the Vendor Management module.
 *
 * NOTE: Permission checking is temporarily DEV-STUBBED (same pattern as the
 * vendor-bill / payment-management modules). For production, replace the block
 * below with:
 *
 *   const { loading, can } = useModulePermissions('vendors', ['view','create','update','delete','audit-view'])
 *
 * and wrap the pages in <PageAccessGuard featureName="vendors" requiredAction="view">.
 * The menu keys `vendors` / `vendor-types` auto-register as permission features.
 *
 * Toasts come from `@/utils/toast` (showToast) directly — no wrapper needed.
 */
export const usePageSetup = () => {
  const permissionsLoading = false;
  const uiPermissions = useMemo(() => ({
    canView: true,
    canCreate: true,
    canUpdate: true,
    canDelete: true,
    canAuditView: true,
    isSuperUser: true,
  }), []);

  return { uiPermissions, permissionsLoading };
};
