import { useMemo, useCallback } from 'react';
import { showToast } from '@/utils/toast';

/**
 * Permissions + toast helper for the Vendor Management module.
 *
 * NOTE: Permission checking is temporarily DEV-STUBBED (same pattern as the
 * vendor-bill / payment-management modules). For production, restore a real
 * usePagePermissions('vendors'|'vendor-types') block and wrap pages in
 * <PageAccessGuard featureName="vendors" requiredAction="view">.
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

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type);
  }, []);

  return { uiPermissions, permissionsLoading, showAlert };
};
