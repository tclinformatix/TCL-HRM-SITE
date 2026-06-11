import { useMemo, useCallback } from 'react';
// import { usePagePermissions } from '@/hooks/usePermissions';
import { showToast } from '@/utils/toast';

/**
 * Permissions + toast helper for the Accounting Reports module.
 * Mirrors voucher-management/usePageSetup with the `accounting-reports` feature key.
 *
 * NOTE: Permission checking is temporarily DISABLED for development.
 * Re-enable for production by restoring the usePagePermissions block below
 * (and the <PageAccessGuard> wrappers in the page.jsx files).
 */
export const usePageSetup = () => {
    // ── Production permission gating (re-enable later) ──────────────────────────
    // const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
    //     'accounting-reports', ['view', 'export']
    // );
    //
    // const uiPermissions = useMemo(() => ({
    //     canView:   hasPermission('view'),
    //     canExport: hasPermission('export'),
    //     isSuperUser,
    // }), [hasPermission, isSuperUser]);
    //
    // const permissionsLoading = false; // ← remove when restoring the block above

    // ── Dev stub: everything allowed, no permission load ───────────────────────
    const permissionsLoading = false;
    const uiPermissions = useMemo(() => ({
        canView:   true,
        canExport: true,
        isSuperUser: true,
    }), []);

    const showAlert = useCallback((message, type = 'success') => {
        showToast(message, type);
    }, []);

    return { uiPermissions, permissionsLoading, showAlert };
};
