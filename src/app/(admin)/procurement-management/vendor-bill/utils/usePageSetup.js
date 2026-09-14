import { useMemo, useCallback } from 'react';
import useModulePermissions from '@/hooks/useModulePermissions';
import { showToast } from '@/utils/toast';

/**
 * Permissions + toast helper for the Vendor Bill (AP creation) module.
 *
 * The action list mirrors what the API enforces (see VendorBillViewSet). Approval is
 * handled by the signatory engine rather than a bill-level endpoint, so `canApprove`
 * tracks the submit grant and the SignatoryCard does the rest.
 */
export const usePageSetup = () => {
    const { loading: permissionsLoading, can, isSuperUser } = useModulePermissions('vendor-bill');

    const uiPermissions = useMemo(() => ({
        canView: can.view,
        canCreate: can.create,
        canUpdate: can.update,
        canSubmit: can.submit,
        canReject: can.reject,
        canReverse: can.reverse,
        // Approval runs through the signatory engine, not a vendor-bill endpoint.
        canApprove: can.submit,
        canOverride: can.submit,
        // No delete endpoint on VendorBillViewSet.
        canDelete: false,
        canAuditView: can.audit_view || can.view,
        canAuditViewModel: can.audit_view_model || can.view,
        isSuperUser,
    }), [can, isSuperUser]);

    const showAlert = useCallback((message, type = 'success') => {
        showToast(message, type);
    }, []);

    return {
 uiPermissions,
permissionsLoading,
showAlert 
};
};
