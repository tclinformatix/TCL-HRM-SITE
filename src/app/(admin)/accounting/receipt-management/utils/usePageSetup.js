import { useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import { showToast } from '@/utils/toast';

/**
 * Permissions + toast helper for the Receipt Management (AR) module.
 *
 * The action list mirrors what the API actually enforces (see ReceiptViewSet). Unlike
 * Payment, receipt approval has no signatory-engine gate behind it — the permission
 * check is the only thing guarding it, so the action list has to be right.
 */
export const usePageSetup = () => {
    const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
        'receipt-management',
        [
            'view', 'create', 'allocate', 'submit', 'approve',
            'reject', 'post', 'cancel', 'reverse',
        ]
    );

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canAllocate: hasPermission('allocate'),
        canSubmit: hasPermission('submit'),
        canApprove: hasPermission('approve'),
        canReject: hasPermission('reject'),
        canPost: hasPermission('post'),
        canCancel: hasPermission('cancel'),
        canReverse: hasPermission('reverse'),
        // No update/delete endpoint on ReceiptViewSet; allocations are the editable part.
        canUpdate: hasPermission('allocate'),
        canDelete: false,
        canOverride: false,
        canAuditView: hasPermission('view'),
        isSuperUser,
    }), [hasPermission, isSuperUser]);

    const showAlert = useCallback((message, type = 'success') => {
        showToast(message, type);
    }, []);

    return { uiPermissions, permissionsLoading, showAlert };
};
