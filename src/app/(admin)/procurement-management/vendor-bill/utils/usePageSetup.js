import { useMemo, useCallback } from 'react';
import { usePagePermissions } from '@/hooks/usePermissions';
import { showToast } from '@/utils/toast';

/**
 * Permissions + toast helper for the Vendor Bill (AP creation) module.
 *
 * The action list mirrors what the API enforces (see VendorBillViewSet). Approval is
 * handled by the signatory engine rather than a bill-level endpoint, so `canApprove`
 * tracks the submit grant and the SignatoryCard does the rest.
 */
export const usePageSetup = () => {
    const { loading: permissionsLoading, hasPermission, isSuperUser } = usePagePermissions(
        'vendor-bill',
        ['view', 'create', 'update', 'submit', 'reject', 'reverse', 'hold', 'audit-view', 'audit-view-model']
    );

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('view'),
        canCreate: hasPermission('create'),
        canUpdate: hasPermission('update'),
        canSubmit: hasPermission('submit'),
        canReject: hasPermission('reject'),
        canReverse: hasPermission('reverse'),
        // Payment hold keeps a disputed bill out of oldest-first payments.
        canHold: hasPermission('hold'),
        // Approval runs through the signatory engine, not a vendor-bill endpoint.
        canApprove: hasPermission('submit'),
        canOverride: hasPermission('submit'),
        // No delete endpoint on VendorBillViewSet.
        canDelete: false,
        canAuditView: hasPermission('audit-view') || hasPermission('view'),
        canAuditViewModel: hasPermission('audit-view-model') || hasPermission('view'),
        isSuperUser,
    }), [hasPermission, isSuperUser]);

    const showAlert = useCallback((message, type = 'success') => {
        showToast(message, type);
    }, []);

    return {
 uiPermissions,
permissionsLoading,
showAlert 
};
};
