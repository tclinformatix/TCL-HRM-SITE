import { useMemo, useCallback } from 'react';
// import { usePagePermissions } from '@/hooks/usePermissions';
import { showToast } from '@/utils/toast';

/**
 * Permissions + toast helper for the Cheque Management module.
 *
 * NOTE: Permission checking is temporarily DISABLED for development (same as the
 * bank-management / accounting-reports modules). Re-enable for production by
 * restoring the usePagePermissions block below (and a <PageAccessGuard> wrapper
 * in page.jsx). Reprint should additionally be gated on a `cheque-management:reprint`
 * action.
 */
export const usePageSetup = () => {
    // ── Production permission gating (re-enable later) ──────────────────────────
    // const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
    //     'cheque-management', ['view', 'create', 'update', 'delete', 'reprint']
    // );
    // const uiPermissions = useMemo(() => ({
    //     canView:    hasPermission('view'),
    //     canCreate:  hasPermission('create'),
    //     canUpdate:  hasPermission('update'),
    //     canDelete:  hasPermission('delete'),
    //     canReprint: hasPermission('reprint'),
    //     isSuperUser,
    // }), [hasPermission, isSuperUser]);

    // ── Dev stub: everything allowed, no permission load ───────────────────────
    const permissionsLoading = false;
    const uiPermissions = useMemo(() => ({
        canView: true,
        canCreate: true,
        canUpdate: true,
        canDelete: true,
        canReprint: true,
        isSuperUser: true,
    }), []);

    const showAlert = useCallback((message, type = 'success') => {
        showToast(message, type);
    }, []);

    return { uiPermissions, permissionsLoading, showAlert };
};
