import { useMemo, useCallback } from 'react';
// import { usePagePermissions } from '@/hooks/usePermissions';
import { showToast } from '@/utils/toast';

/**
 * Permissions + toast helper for the Bank Management module.
 *
 * NOTE: Permission checking is temporarily DISABLED for development (same as the
 * accounting-reports module). Re-enable for production by restoring the
 * usePagePermissions block below (and the <PageAccessGuard> wrapper in page.jsx).
 */
export const usePageSetup = () => {
    // ── Production permission gating (re-enable later) ──────────────────────────
    // const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
    //     'bank-management', ['view', 'create', 'update', 'delete']
    // );
    // const uiPermissions = useMemo(() => ({
    //     canView:   hasPermission('view'),
    //     canCreate: hasPermission('create'),
    //     canUpdate: hasPermission('update'),
    //     canDelete: hasPermission('delete'),
    //     isSuperUser,
    // }), [hasPermission, isSuperUser]);

    // ── Dev stub: everything allowed, no permission load ───────────────────────
    const permissionsLoading = false;
    const uiPermissions = useMemo(() => ({
        canView: true,
        canCreate: true,
        canUpdate: true,
        canDelete: true,
        isSuperUser: true,
    }), []);

    const showAlert = useCallback((message, type = 'success') => {
        showToast(message, type);
    }, []);

    return { uiPermissions, permissionsLoading, showAlert };
};
