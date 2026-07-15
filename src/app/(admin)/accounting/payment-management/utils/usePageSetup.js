import { useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import { showToast } from '@/utils/toast';

/**
 * Permissions + toast helper for the Payment Management module.
 *
 * The action list mirrors what the API actually enforces (see PaymentViewSet) — posting
 * to the GL and releasing funds are separately grantable, so a user who may approve a
 * payment does not automatically get to disburse it.
 */
export const usePageSetup = () => {
    const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
        'payment-management',
        [
            'view', 'create', 'submit', 'approve', 'reject',
            'release', 'post', 'cancel', 'reverse', 'override',
        ]
    );

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canSubmit: hasPermission('submit'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canRelease: hasPermission('release'),
        canPost: hasPermission('post'),
        canCancel: hasPermission('cancel'),
        canReverse: hasPermission('reverse'),
        canOverride: hasPermission('override'),
        // No update/delete endpoint exists on PaymentViewSet — a payment is amended by
        // cancelling or reversing it, so these stay false rather than promising an
        // action the API cannot honour.
        canUpdate: false,
        canDelete: false,
        canAuditView: hasPermission('view'),
        isSuperUser,
    }), [hasPermission, isSuperUser]);

    const showAlert = useCallback((message, type = 'success') => {
        showToast(message, type);
    }, []);

    return { uiPermissions, permissionsLoading, showAlert };
};
