import { useMemo, useCallback } from 'react';
// import { usePagePermissions } from '@/hooks/usePermissions';
import { showToast } from '@/utils/toast';

/**
 * Permissions + toast helper for the Vendor Bill (AP creation) module.
 *
 * NOTE: Permission checking is temporarily DISABLED for development (same as the
 * payment-management module). Re-enable for production by restoring the
 * usePagePermissions block and a <PageAccessGuard> wrapper in page.jsx.
 */
export const usePageSetup = () => {
    const permissionsLoading = false;
    const uiPermissions = useMemo(() => ({
        canView: true,
        canCreate: true,
        canUpdate: true,
        canDelete: true,
        canApprove: true,
        canReject: true,
        canOverride: true,
        canAuditView: true,
        isSuperUser: true,
    }), []);

    const showAlert = useCallback((message, type = 'success') => {
        showToast(message, type);
    }, []);

    return {
 uiPermissions,
permissionsLoading,
showAlert 
};
};
