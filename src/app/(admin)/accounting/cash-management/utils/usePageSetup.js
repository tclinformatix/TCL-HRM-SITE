import { useMemo, useCallback } from 'react';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { showToast } from '@/utils/toast';

/** Permissions + toast helper for Cash Management. */
export const usePageSetup = () => {
    const featuresConfig = useMemo(() => ({
        'cash-management': ['view', 'create', 'update', 'delete', 'export', 'audit-view', 'audit-view-model']
    }), []);

    const { loading: permissionsLoading, hasPermission, isSuperUser } = useBulkPagePermissions(featuresConfig);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('cash-management', 'view'),
        canCreate: hasPermission('cash-management', 'create'),
        canUpdate: hasPermission('cash-management', 'update'),
        canDelete: hasPermission('cash-management', 'delete'),
        canExport: hasPermission('cash-management', 'export'),
        canAuditView: hasPermission('cash-management', 'audit-view'),
        canAuditViewModel: hasPermission('cash-management', 'audit-view-model'),
        isSuperUser,
    }), [hasPermission, isSuperUser]);

    const showAlert = useCallback((message, type = 'success') => {
        showToast(message, type === 'danger' ? 'danger' : type === 'warning' ? 'warning' : 'success');
    }, []);

    return { uiPermissions, permissionsLoading, showAlert };
};

