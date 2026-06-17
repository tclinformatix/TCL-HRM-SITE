import { useMemo, useCallback } from 'react';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { showToast } from '@/utils/toast';

export const usePageSetup = () => {
    const featuresConfig = useMemo(() => ({
        'electronic-banking': ['view', 'create', 'update', 'delete', 'export', 'audit-view', 'audit-view-model']
    }), []);

    const { loading: permissionsLoading, hasPermission, isSuperUser } = useBulkPagePermissions(featuresConfig);

    const uiPermissions = useMemo(() => ({
        canView: hasPermission('electronic-banking', 'view'),
        canCreate: hasPermission('electronic-banking', 'create'),
        canUpdate: hasPermission('electronic-banking', 'update'),
        canDelete: hasPermission('electronic-banking', 'delete'),
        canExport: hasPermission('electronic-banking', 'export'),
        canAuditView: hasPermission('electronic-banking', 'audit-view'),
        canAuditViewModel: hasPermission('electronic-banking', 'audit-view-model'),
        isSuperUser,
    }), [hasPermission, isSuperUser]);

    const showAlert = useCallback((message, type = 'success') => {
        showToast(message, type === 'danger' ? 'danger' : type === 'warning' ? 'warning' : 'success');
    }, []);

    return { uiPermissions, permissionsLoading, showAlert };
};
