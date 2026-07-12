import { useMemo, useCallback } from 'react';
// import { usePagePermissions } from '@/hooks/usePermissions';
import { showToast } from '@/utils/toast';

/**
 * Permissions + toast helper for the Payment Management module.
 *
 * NOTE: Permission checking is temporarily DISABLED for development (same as the
 * cheque-management / bank-management modules). Re-enable for production by
 * restoring the usePagePermissions block below (and a <PageAccessGuard> wrapper in
 * page.jsx). The approval actions are also gated by the signatory engine itself.
 */
export const usePageSetup = () => {
    // ── Production permission gating (re-enable later) ──────────────────────────
    // const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
    //     'payment-management', ['view', 'create', 'update', 'delete', 'approve', 'reject', 'override', 'audit-view']
    // );
    // const uiPermissions = useMemo(() => ({
    //     canView:     hasPermission('view'),
    //     canCreate:   hasPermission('create'),
    //     canUpdate:   hasPermission('update'),
    //     canDelete:   hasPermission('delete'),
    //     canApprove:  hasPermission('approve'),
    //     canReject:   hasPermission('reject'),
    //     canOverride: hasPermission('override'),
    //     canAuditView: hasPermission('audit-view'),
    //     isSuperUser,
    // }), [hasPermission, isSuperUser]);

    // ── Dev stub: everything allowed, no permission load ───────────────────────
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
