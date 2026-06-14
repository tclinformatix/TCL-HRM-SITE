import { useMemo, useCallback } from 'react';
import { showToast } from '@/utils/toast';

/**
 * Permissions + toast helper for the Electronic Banking (EFT) module.
 * Permission gating is dev-stubbed (re-enable usePagePermissions for production).
 */
export const usePageSetup = () => {
    const permissionsLoading = false;
    const uiPermissions = useMemo(() => ({
        canView: true, canCreate: true, canUpdate: true, canDelete: true, isSuperUser: true,
    }), []);
    const showAlert = useCallback((message, type = 'success') => showToast(message, type), []);
    return { uiPermissions, permissionsLoading, showAlert };
};
